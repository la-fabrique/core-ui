# Sign-in: `core-ui/auth`

OpenID Connect sign-in for a single-page app: authorization code + PKCE, silent token renewal, step-up. The [README](../README.md#quick-start) covers the setup and what to register on the authorization server; this page covers the rest of the API.

```ts
// src/auth.ts
import { createOidcAuth } from 'core-ui/auth';

export const auth = createOidcAuth({
    authority: 'https://sso.example.com/realms/acme',
    clientId: 'my-app',
    homePath: '/',
});
```

| Function | What it does |
| --- | --- |
| `auth.start()` | At startup: completes the callback, resumes the session, or redirects to sign-in. `null` while redirecting. Rejects when the session can't be resumed for now (network, provider down) |
| `auth.signIn(options?)` | Redirects to sign-in, whether or not a session exists. A call made within 3 seconds of another redirect joins it |
| `auth.currentUser()` | The signed-in user, or `null` without a session; never redirects. Rejects when an expired token can't be renewed for now (network, provider down) |
| `auth.fetch(input, init?)` | `fetch` with the user's token; redirects to sign-in without a session, or on a 401 once the provider confirms the session has ended |
| `auth.onUserLoaded(listener)` | Calls `listener` with the new user after each sign-in or token renewal; returns the function that unsubscribes |
| `auth.onSessionEnded(listener)` | Calls `listener` when the provider refuses to renew the session, before any redirect; returns the function that unsubscribes |
| `auth.isSessionEnded()` | Whether that has happened since the page loaded |
| `auth.signOut()` | Ends the session at the provider, then returns to `<origin>/` |
| `accessTokenClaims(user)` | Claims of the access token, **not verified** |

## Call an API with the token

`auth.fetch` takes the same arguments as `fetch` and adds the `Authorization` header:

```ts
import { auth } from './auth';

export async function listRequests(): Promise<unknown> {
    const response = await auth.fetch('/api/requests');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
}
```

- An expired token is renewed first. Simultaneous calls share a single renewal.
- Without a session, it redirects to sign-in, then the user comes back to the same page. The redirect is immediate: what they were typing is lost unless your app saves it.
- When the API answers 401, the provider is asked by renewing the token:

    | The provider answers | What `auth.fetch` does |
    | --- | --- |
    | `invalid_grant` | The session has ended: the app is told (`onSessionEnded`) and it redirects to sign-in, however recent the sign-in. One exception, below |
    | New tokens | The session is alive: the request is sent once more with the new token, and that answer is returned, a second 401 included. No redirect |
    | Nothing usable (network, 5xx) | Nothing is known: the 401 is returned, without a redirect |

- To avoid a sign-in loop, the 401 is returned when the user has signed in again less than a minute ago because their session had ended, and neither the API nor the provider has accepted their tokens since.
- To avoid a renewal loop, a 401 less than 10 seconds after a renewal caused by another 401 is returned without asking the provider again.
- The request is not sent again when its body can be read only once (a `ReadableStream`, or a `Request` that carries a body): the 401 is returned. Pass the body in `init` as a string, a `Blob` or a `FormData` to have it sent again.
- Sent again means the API may receive the request twice. It answered 401 the first time, so it should not have acted on it.
- Without a refresh token the provider can't be asked: a 401 redirects to sign-in, except within a minute of signing in, where it is returned like any other response, since signing in again would loop.
- When the token can't be renewed because of the network or the provider, it rejects like `fetch` does and the session is kept.

> [!WARNING]
> The token goes to whatever URL you pass. Use `auth.fetch` only for APIs meant to receive it, and plain `fetch` for the rest.

For a client that doesn't use `fetch`, take the token from `currentUser()` at each request rather than keeping it in a variable.

## Tell the user their session has ended

Once `auth.start()` has run, the token is renewed each time the tab becomes visible again. If the provider answers `invalid_grant`, the session has ended (signed out from another app, session revoked): the app is told (`onSessionEnded`), then the user is sent to sign in and comes back to the same page. The same happens when the renewal of a token about to expire is refused. Any other failure keeps the session, and the renewal is tried again later.

So after signing out from app B, going back to the tab of app A leads to the sign-in page. A tab that stays visible, in a window next to B, notices it at its next 401 or token renewal.

What the user was typing is lost unless your app saves it. `onSessionEnded` listeners run just before the redirect: save drafts there, synchronously.

```ts
auth.onSessionEnded(() => sessionStorage.setItem('draft', currentDraft()));
```

The page can stay on screen after that: the user cancelled the navigation (`beforeunload`), or a redirect was held back to avoid a loop. Show a message for that case, with your own texts:

```tsx
import { Notice } from 'core-ui/Feedback';
import { Button } from 'core-ui/primitives/button';
import { useSyncExternalStore } from 'react';
import { auth } from './auth';

export function SessionEndedNotice() {
    const ended = useSyncExternalStore(auth.onSessionEnded, auth.isSessionEnded);
    if (!ended) return null;
    return (
        <Notice
            tone="warning"
            role="status"
            title="Your session has ended"
            description="Save what you were typing, then sign in again."
            action={<Button onClick={() => void auth.signIn()}>Sign in again</Button>}
        />
    );
}
```

`signIn()` comes back to the current page. There is no need to call it from an `onSessionEnded` listener: doing so still gives a single redirect, but bypasses the protection against sign-in loops.

### What it needs from the provider

The check relies on the provider revoking refresh tokens when the session ends. [OpenID Connect Back-Channel Logout 1.0, section 2.7](https://openid.net/specs/openid-connect-backchannel-1_0.html#BCActions) says it SHOULD, for those issued without `offline_access`: don't add that scope.

It is a recommendation, and some providers don't follow it. With them nothing breaks: the renewal succeeds and the app goes on as before, but the end of the session goes unnoticed. The user then signs in again only once the provider refuses the refresh token, such as when it expires: a 401 from the API does not redirect while the provider still renews. If a session must end everywhere at once, the API has to check it.

A provider that issues no refresh token works too: there is no check, and the user signs in again when the access token expires.

## Step-up: ask for a stronger or fresher sign-in

Before a sensitive action, send the user back to the provider with a requirement:

```ts
import { auth } from './auth';

export function confirmIdentity() {
    return auth.signIn({
        returnTo: '/payments/new',
        acrValues: 'mfa',
        maxAge: 0,
    });
}
```

- `returnTo`: path to land on afterwards, the current page by default.
- `acrValues`: authentication level requested (`acr_values`). The accepted values are those of your provider.
- `maxAge`: maximum age of the last authentication, in seconds (`max_age`); `0` asks the user to authenticate again.

`signIn()` leaves the page: save anything the user has typed first.

These options are a request, and core-ui doesn't check that the provider honored it. The API that carries out the action must check the `acr` and `auth_time` claims of the token it receives.

## Follow token renewals

For code that keeps a copy of the token, such as an open connection:

```tsx
import { useEffect } from 'react';
import { auth } from './auth';

export function useTokenRenewal(onToken: (token: string) => void) {
    useEffect(() => auth.onUserLoaded(user => onToken(user.access_token)), [onToken]);
}
```

The token is also renewed each time the tab becomes visible again, so the listener is called then too. The renewal doesn't wait for a promise the listener returns: handle its errors there.

`onUserLoaded` doesn't call the listener for the session already open: read that one with `currentUser()`.

## Read the claims of the access token

```ts
import { accessTokenClaims, type User } from 'core-ui/auth';

export function canSeeAdminMenu(user: User) {
    const { roles } = accessTokenClaims(user);
    return Array.isArray(roles) && roles.includes('admin');
}
```

> [!WARNING]
> `accessTokenClaims` decodes the token **without verifying its signature**. Use it to adapt what is displayed, never to grant access: verifying the token and the permissions is the job of the API that receives it.

It returns `{}` when the token can't be decoded, for instance when the provider issues opaque access tokens. Values are typed `unknown`: check their type before using them.
