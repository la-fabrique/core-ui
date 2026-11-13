// Connexion OpenID Connect d'une SPA : client public, code d'autorisation avec PKCE S256 (oidc-client-ts). Générique :
// l'application fournit l'émetteur, son client et sa page d'accueil ; rien n'y dépend d'un serveur d'autorisation.
import { type User, UserManager, WebStorageStateStore } from 'oidc-client-ts';

export type { User } from 'oidc-client-ts';

export type OidcAuthOptions = {
    /** Émetteur OpenID Connect (son document de découverte est lu sous /.well-known/openid-configuration). */
    authority: string;
    clientId: string;
    /** Page ouverte après la connexion quand aucune autre n'était demandée. */
    homePath: string;
    /** Scopes demandés ; `openid` par défaut. */
    scope?: string;
    /** Chemin de retour de la connexion, enregistré au serveur d'autorisation ; `/callback` par défaut. */
    callbackPath?: string;
};

export type SignInOptions = {
    /** Page où revenir après la connexion ; la page en cours par défaut. */
    returnTo?: string;
    /** Niveau d'authentification exigé (OpenID Connect, `acr_values`). */
    acrValues?: string;
    /** Âge maximal de l'authentification, en secondes (`max_age`) ; 0 force une nouvelle authentification. */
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
        // Jetons gardés le temps de l'onglet seulement ; renouvellement par le jeton de rafraîchissement.
        userStore: new WebStorageStateStore({ store: window.sessionStorage }),
        automaticSilentRenew: true
    });

    /** Redirige vers le serveur d'autorisation, puis revient sur `returnTo`. */
    function signIn({ returnTo = currentPage(), acrValues, maxAge }: SignInOptions = {}): Promise<void> {
        return userManager.signinRedirect({
            state: { returnTo } satisfies SignInState,
            ...(acrValues ? { acr_values: acrValues } : {}),
            ...(maxAge === undefined ? {} : { max_age: maxAge })
        });
    }

    /** Utilisateur de l'onglet ; un jeton expiré est renouvelé, faute de quoi il n'y a plus d'utilisateur. */
    async function currentUser(): Promise<User | null> {
        const user = await userManager.getUser();
        if (!user) return null;
        if (!user.expired) return user;
        try {
            return await userManager.signinSilent();
        } catch {
            return null;
        }
    }

    /**
     * Démarre la session de la page : termine la connexion au retour du serveur d'autorisation, ou reprend
     * l'utilisateur de l'onglet. Sans utilisateur, part se connecter et rend null : la page va être quittée.
     */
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

    /** Ferme la session de l'onglet et celle du serveur d'autorisation. */
    const signOut = () => userManager.signoutRedirect();

    /** Appelée à chaque jeton obtenu ou renouvelé ; rend la fonction qui la retire. */
    function onUserLoaded(listener: (user: User) => void): () => void {
        userManager.events.addUserLoaded(listener);
        return () => userManager.events.removeUserLoaded(listener);
    }

    return { authority: options.authority, start, signIn, currentUser, signOut, onUserLoaded };
}

const currentPage = () => window.location.pathname + window.location.search;

/** Claims du jeton d'accès (JWT), sans vérification : celle-ci revient à l'API qui le reçoit. */
export function accessTokenClaims(user: User): Record<string, unknown> {
    try {
        const payload = user.access_token.split('.')[1] ?? '';
        return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
    } catch {
        return {};
    }
}
