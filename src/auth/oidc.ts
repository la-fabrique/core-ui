import { ErrorResponse, type User, UserManager, WebStorageStateStore } from 'oidc-client-ts';

export type { User } from 'oidc-client-ts';

export type OidcAuthOptions = {
    /** Issuer URL, without the /.well-known/openid-configuration suffix. */
    authority: string;
    clientId: string;
    /** Where to land after sign-in when no other page was requested. */
    homePath: string;
    scope?: string;
    /** Must be registered as a redirect URI on the authorization server. */
    callbackPath?: string;
};

export type SignInOptions = {
    returnTo?: string;
    acrValues?: string;
    /** Seconds; 0 forces the user to authenticate again. */
    maxAge?: number;
};

type SignInState = { returnTo?: string };

/** Without a refresh token the provider can't be asked: a 401 this soon after a sign-in is taken as not about the session, signing in again would loop. */
const JUST_SIGNED_IN_MS = 60_000;

export type OidcAuth = ReturnType<typeof createOidcAuth>;

export function createOidcAuth(options: OidcAuthOptions) {
    const callbackPath = options.callbackPath ?? '/callback';
    const signedInAtKey = `core-ui.signed-in-at:${options.authority}:${options.clientId}`;
    const userManager = new UserManager({
        authority: options.authority,
        client_id: options.clientId,
        redirect_uri: `${window.location.origin}${callbackPath}`,
        post_logout_redirect_uri: `${window.location.origin}/`,
        scope: options.scope ?? 'openid',
        response_type: 'code',
        // Tokens live only as long as the tab; silent renew relies on the refresh token.
        userStore: new WebStorageStateStore({ store: window.sessionStorage }),
        // Defaults to redirect_uri: without a refresh token, the app would be loaded in a hidden iframe on its callback page.
        silent_redirect_uri: '',
        // Its renewals would bypass renew() and could race with it: the expiring event below replaces it.
        automaticSilentRenew: false
    });
    // No getUser() in this handler: it re-arms the event, which would retry every second while the provider is down.
    userManager.events.addAccessTokenExpiring(renewInBackground);

    let sessionEnded = false;
    const sessionEndedListeners = new Set<() => void>();

    let redirection: Promise<void> | undefined;

    // One redirect at a time: the requests of a screen fail together, and an app may sign in from onSessionEnded next to fetch().
    function signIn({ returnTo = currentPage(), acrValues, maxAge }: SignInOptions = {}): Promise<void> {
        redirection ??= userManager
            .signinRedirect({
                state: { returnTo } satisfies SignInState,
                ...(acrValues ? { acr_values: acrValues } : {}),
                ...(maxAge === undefined ? {} : { max_age: maxAge })
            })
            .finally(() => {
                redirection = undefined;
            });
        return redirection;
    }

    let renewal: Promise<User | null> | undefined;

    // Shared by concurrent callers: a provider that rotates refresh tokens rejects the second use of the same one.
    function renew(): Promise<User | null> {
        if (sessionEnded) return Promise.resolve(null);
        renewal ??= userManager
            .signinSilent()
            .catch((error: unknown) => {
                // Any other failure (network, 5xx) says nothing about the session.
                if (!(error instanceof ErrorResponse && error.error === 'invalid_grant')) throw error;
                sessionEnded = true;
                for (const listener of sessionEndedListeners) listener();
                return null;
            })
            .finally(() => {
                renewal = undefined;
            });
        return renewal;
    }

    // A failure is tried again when the tab becomes visible or the expired token is needed.
    async function renewInBackground(): Promise<void> {
        await renew().catch(() => undefined);
    }

    async function handleVisibilityChange(): Promise<void> {
        if (document.visibilityState !== 'visible') return;
        const user = await userManager.getUser();
        if (user?.refresh_token) await renewInBackground();
    }

    /** Null without a session; rejects when an expired token can't be renewed for now (network, provider down). */
    async function currentUser(): Promise<User | null> {
        const user = await userManager.getUser();
        if (!user) return null;
        if (!user.expired) return user;
        return user.refresh_token ? renew() : null;
    }

    const justSignedIn = () => Date.now() - Number(window.sessionStorage.getItem(signedInAtKey) ?? 0) < JUST_SIGNED_IN_MS;

    /** The user to send the request again with, after a 401; null when it is returned as is. Redirects when the session has ended. */
    async function userAfterUnauthorized(sent: User): Promise<User | null> {
        if (!sent.refresh_token) {
            if (!justSignedIn()) await signIn();
            return null;
        }
        // Only the provider knows whether the session has ended: the time since sign-in doesn't tell.
        const stored = await userManager.getUser();
        // Another request has renewed the token since this one left: no need to ask again.
        if (stored && !stored.expired && stored.access_token !== sent.access_token) return stored;
        const renewed = await renew().catch(() => undefined);
        if (renewed === null) await signIn();
        return renewed ?? null;
    }

    /** `fetch` with the person's token; redirects to sign-in without a session, or on a 401 once the provider confirms the session has ended. Only for APIs meant to receive the token. */
    async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
        const user = await currentUser();
        if (!user) {
            await signIn();
            throw new Error('Not signed in');
        }
        const send = (token: string) => {
            const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
            headers.set('Authorization', `Bearer ${token}`);
            return fetch(input, { ...init, headers });
        };
        const response = await send(user.access_token);
        if (response.status !== 401) return response;
        const renewed = await userAfterUnauthorized(user);
        // A stream can be read once: the 401 is then the answer.
        const readOnce = init?.body instanceof ReadableStream || (input instanceof Request && input.body !== null && init?.body == null);
        if (!renewed || readOnce) return response;
        return send(renewed.access_token);
    }

    /** Resolves to null while redirecting to sign-in: the page is about to unload, render nothing. */
    async function start(): Promise<User | null> {
        document.addEventListener('visibilitychange', handleVisibilityChange);
        if (window.location.pathname === callbackPath) {
            const user = await userManager.signinRedirectCallback();
            window.sessionStorage.setItem(signedInAtKey, String(Date.now()));
            const returnTo = (user.state as SignInState | undefined)?.returnTo;
            window.history.replaceState(null, '', !returnTo || returnTo.startsWith(callbackPath) ? options.homePath : returnTo);
            return user;
        }
        const user = await currentUser();
        if (!user) await signIn();
        return user;
    }

    const signOut = () => userManager.signoutRedirect();

    function onUserLoaded(listener: (user: User) => void): () => void {
        userManager.events.addUserLoaded(listener);
        return () => userManager.events.removeUserLoaded(listener);
    }

    /** Told once, when the provider refuses to renew the session. */
    function onSessionEnded(listener: () => void): () => void {
        sessionEndedListeners.add(listener);
        return () => {
            sessionEndedListeners.delete(listener);
        };
    }

    const isSessionEnded = () => sessionEnded;

    return { authority: options.authority, start, signIn, currentUser, fetch: authFetch, signOut, onUserLoaded, onSessionEnded, isSessionEnded };
}

const currentPage = () => window.location.pathname + window.location.search;

/** Decoded without signature verification: verifying is the job of the API receiving the token. */
export function accessTokenClaims(user: User): Record<string, unknown> {
    try {
        const payload = user.access_token.split('.')[1] ?? '';
        const bytes = Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
        // atob yields one character per byte: claims are UTF-8, so a name like "José" has to be decoded again.
        return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    } catch {
        return {};
    }
}
