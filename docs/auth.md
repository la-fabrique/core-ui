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
| `auth.start()` | At startup: completes the callback, resumes the session, or redirects to sign-in. `null` while redirecting |
| `auth.signIn(options?)` | Redirects to sign-in, whether or not a session exists |
| `auth.currentUser()` | The signed-in user, or `null`; never redirects |
| `auth.onUserLoaded(listener)` | Calls `listener` with the new user after each sign-in or token renewal; returns the function that unsubscribes |
| `auth.signOut()` | Ends the session at the provider, then returns to `<origin>/` |
| `accessTokenClaims(user)` | Claims of the access token, **not verified** |

## Call an API with the token

`currentUser()` renews an expired token before answering, and gives `null` when it can't. Simultaneous calls share a single renewal. Ask for it at each request rather than keeping the token in a variable:

```ts
import { auth } from './auth';

export async function fetchWithToken(url: string, init: RequestInit = {}) {
    const user = await auth.currentUser();
    if (!user) {
        // The page is about to unload; signIn() comes back to it afterwards.
        await auth.signIn();
        throw new Error('Signed out');
    }
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${user.access_token}`);
    return fetch(url, { ...init, headers });
}
```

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
