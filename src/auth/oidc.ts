import { type User, UserManager, WebStorageStateStore } from 'oidc-client-ts';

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

export type OidcAuth = ReturnType<typeof createOidcAuth>;

export function createOidcAuth(options: OidcAuthOptions) {
    const callbackPath = options.callbackPath ?? '/callback';
    const userManager = new UserManager({
        authority: options.authority,
        client_id: options.clientId,
        redirect_uri: `${window.location.origin}${callbackPath}`,
        post_logout_redirect_uri: `${window.location.origin}/`,
        scope: options.scope ?? 'openid',
        response_type: 'code',
        // Tokens live only as long as the tab; silent renew relies on the refresh token.
        userStore: new WebStorageStateStore({ store: window.sessionStorage }),
        automaticSilentRenew: true
    });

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
        renewal ??= userManager
            .signinSilent()
            .catch(() => null)
            .finally(() => {
                renewal = undefined;
            });
        return renewal;
    }

    async function currentUser(): Promise<User | null> {
        const user = await userManager.getUser();
        if (!user) return null;
        return user.expired ? renew() : user;
    }

    /** Resolves to null while redirecting to sign-in: the page is about to unload, render nothing. */
    async function start(): Promise<User | null> {
        if (window.location.pathname === callbackPath) {
            const user = await userManager.signinRedirectCallback();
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

    return { authority: options.authority, start, signIn, currentUser, signOut, onUserLoaded };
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
