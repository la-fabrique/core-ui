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

/** A 401 this soon after a sign-in is not about the session: signing in again would loop. */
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

    function signIn({ returnTo = currentPage(), acrValues, maxAge }: SignInOptions = {}): Promise<void> {
        return userManager.signinRedirect({
            state: { returnTo } satisfies SignInState,
            ...(acrValues ? { acr_values: acrValues } : {}),
            ...(maxAge === undefined ? {} : { max_age: maxAge })
        });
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

    let redirection: Promise<void> | undefined;

    // Shared by the requests of a screen that fail together: one redirect, one sign-in state.
    function redirectToSignIn(): Promise<void> {
        redirection ??= signIn().finally(() => {
            redirection = undefined;
        });
        return redirection;
    }

    const justSignedIn = () => Date.now() - Number(window.sessionStorage.getItem(signedInAtKey) ?? 0) < JUST_SIGNED_IN_MS;

    /** `fetch` with the person's token; redirects to sign-in without a session or on a 401. Only for APIs meant to receive the token. */
    async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
        const user = await currentUser();
        if (!user) {
            await redirectToSignIn();
            throw new Error('Not signed in');
        }
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
        headers.set('Authorization', `Bearer ${user.access_token}`);
        const response = await fetch(input, { ...init, headers });
        if (response.status === 401 && !justSignedIn()) await redirectToSignIn();
        return response;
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
