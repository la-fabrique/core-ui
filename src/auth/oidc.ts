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

type SignInState = { returnTo?: string; sessionEnded?: boolean };

/** Without a refresh token the provider can't be asked: a 401 this soon after a sign-in is taken as not about the session, signing in again would loop. */
const JUST_SIGNED_IN_MS = 60_000;

/** Long enough for the requests of a screen to fail together, short enough for "Sign in again" to work after a cancelled navigation. */
const REDIRECT_JOIN_MS = 3_000;

/** A 401 on a token renewed this recently because of another 401 is not about the token: renewing again could loop through onUserLoaded. */
const UNAUTHORIZED_RENEWAL_MS = 10_000;

export type OidcAuth = ReturnType<typeof createOidcAuth>;

export function createOidcAuth(options: OidcAuthOptions) {
    const callbackPath = options.callbackPath ?? '/callback';
    const signedInAtKey = `core-ui.signed-in-at:${options.authority}:${options.clientId}`;
    const sessionEndedAtKey = `core-ui.session-ended-at:${options.authority}:${options.clientId}`;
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
    userManager.events.addAccessTokenExpiring(handleTokenExpiring);

    let sessionEnded = false;
    const sessionEndedListeners = new Set<() => void>();

    let redirection: { promise: Promise<void>; startedAt: number } | undefined;

    function redirect(navigate: () => Promise<void>): Promise<void> {
        const promise = navigate().finally(() => {
            if (redirection?.promise === promise) redirection = undefined;
        });
        redirection = { promise, startedAt: Date.now() };
        return promise;
    }

    // One redirect at a time: the requests of a screen fail together, and an app may sign in from onSessionEnded next to fetch().
    // Only for a while: the promise of a navigation the user cancelled (beforeunload) never settles.
    function signIn({ returnTo = currentPage(), acrValues, maxAge }: SignInOptions = {}): Promise<void> {
        if (redirection && Date.now() - redirection.startedAt < REDIRECT_JOIN_MS) return redirection.promise;
        return redirect(() =>
            userManager.signinRedirect({
                state: { returnTo, sessionEnded } satisfies SignInState,
                ...(acrValues ? { acr_values: acrValues } : {}),
                ...(maxAge === undefined ? {} : { max_age: maxAge })
            })
        );
    }

    /** For the paths that run by themselves: a provider that refuses the tokens it has just issued would loop. */
    async function signInUnlessLooping(): Promise<void> {
        if (!isWithin(sessionEndedAtKey, JUST_SIGNED_IN_MS)) await signIn();
    }

    // The provider or the API accepts the tokens of this sign-in: a later end of session is a real one.
    const forgetSessionEnd = () => window.sessionStorage.removeItem(sessionEndedAtKey);

    let renewal: Promise<User | null> | undefined;

    // Shared by concurrent callers: a provider that rotates refresh tokens rejects the second use of the same one.
    function renew(): Promise<User | null> {
        if (sessionEnded) return Promise.resolve(null);
        renewal ??= userManager
            .signinSilent()
            .then(user => {
                forgetSessionEnd();
                return user;
            })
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
    const renewInBackground = () => renew().catch(() => undefined);

    async function handleTokenExpiring(): Promise<void> {
        if ((await renewInBackground()) === null) await signInUnlessLooping().catch(() => undefined);
    }

    async function handleVisibilityChange(): Promise<void> {
        if (document.visibilityState !== 'visible') return;
        const user = await userManager.getUser();
        if (!user?.refresh_token) return;
        // No loop to fear: it takes the user to come back to the tab.
        if ((await renewInBackground()) === null) await signIn().catch(() => undefined);
    }

    /** Null without a session; rejects when an expired token can't be renewed for now (network, provider down). */
    async function currentUser(): Promise<User | null> {
        const user = await userManager.getUser();
        if (!user) return null;
        if (!user.expired) return user;
        return user.refresh_token ? renew() : null;
    }

    let unauthorizedRenewal: { token: string; startedAt: number } | undefined;

    /** The user to send the request again with, after a 401; null when it is returned as is. Redirects when the session has ended. */
    async function userAfterUnauthorized(sent: User): Promise<User | null> {
        if (!sent.refresh_token) {
            if (!isWithin(signedInAtKey, JUST_SIGNED_IN_MS)) await signIn();
            return null;
        }
        // Only the provider knows whether the session has ended: the time since sign-in doesn't tell.
        const stored = await userManager.getUser();
        // Another request has renewed the token since this one left: no need to ask again.
        if (stored && !stored.expired && stored.access_token !== sent.access_token) return stored;
        // Requests sent with the token being renewed still share that renewal.
        const renewedInVain =
            unauthorizedRenewal &&
            unauthorizedRenewal.token !== sent.access_token &&
            Date.now() - unauthorizedRenewal.startedAt < UNAUTHORIZED_RENEWAL_MS;
        if (renewedInVain && !sessionEnded) return null;
        unauthorizedRenewal = { token: sent.access_token, startedAt: Date.now() };
        const renewed = await renew().catch(() => undefined);
        if (renewed === null) await signInUnlessLooping();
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
        if (response.status !== 401) {
            forgetSessionEnd();
            return response;
        }
        const renewed = await userAfterUnauthorized(user);
        // A stream can be read once: the 401 is then the answer. The method tells for browsers without Request.body.
        const requestHasBody = input instanceof Request && !['GET', 'HEAD'].includes(input.method) && input.body !== null;
        const readOnce = init?.body instanceof ReadableStream || (requestHasBody && init?.body == null);
        if (!renewed || readOnce) return response;
        return send(renewed.access_token);
    }

    /** Resolves to null while redirecting to sign-in: the page is about to unload, render nothing. */
    async function start(): Promise<User | null> {
        document.addEventListener('visibilitychange', handleVisibilityChange);
        if (window.location.pathname === callbackPath) {
            const user = await userManager.signinRedirectCallback();
            window.sessionStorage.setItem(signedInAtKey, String(Date.now()));
            const { returnTo, sessionEnded: afterSessionEnd } = (user.state as SignInState | undefined) ?? {};
            if (afterSessionEnd) window.sessionStorage.setItem(sessionEndedAtKey, String(Date.now()));
            else forgetSessionEnd();
            window.history.replaceState(null, '', !returnTo || returnTo.startsWith(callbackPath) ? options.homePath : returnTo);
            return user;
        }
        const user = await currentUser();
        if (!user) await signIn();
        return user;
    }

    function signOut(): Promise<void> {
        return redirect(async () => {
            // Its tokens would be stored after the sign-out has removed the session.
            await renewal?.catch(() => undefined);
            await userManager.signoutRedirect();
        });
    }

    function onUserLoaded(listener: (user: User) => void): () => void {
        // The library awaits what a handler returns before the renewal settles: a listener awaiting fetch() could block it for good.
        const handler = (user: User) => {
            listener(user);
        };
        userManager.events.addUserLoaded(handler);
        return () => userManager.events.removeUserLoaded(handler);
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

const isWithin = (storageKey: string, ms: number) => Date.now() - Number(window.sessionStorage.getItem(storageKey) ?? 0) < ms;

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
