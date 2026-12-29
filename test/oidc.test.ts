import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { InMemoryWebStorage } from 'oidc-client-ts';
import { createOidcAuth } from '../src/auth/oidc.ts';

const AUTHORITY = 'https://sso.example.com';
const API = 'https://api.example.com/items';
const SESSION_ENDED_AT = `core-ui.session-ended-at:${AUTHORITY}:my-app`;
const SIGNED_IN_AT = `core-ui.signed-in-at:${AUTHORITY}:my-app`;

type Session = { expired?: boolean; refreshToken?: string; expiresIn?: number };

function openSession({ expired = true, refreshToken = 'refresh-1', expiresIn }: Session = {}) {
    const sessionStorage = new InMemoryWebStorage();
    sessionStorage.setItem(
        `oidc.user:${AUTHORITY}:my-app`,
        JSON.stringify({
            access_token: 'access-1',
            refresh_token: refreshToken || undefined,
            token_type: 'Bearer',
            scope: 'openid',
            profile: { sub: 'user-1' },
            // Without an expiry, no timer keeps the test process alive.
            expires_at: expired ? 1 : expiresIn && Math.floor(Date.now() / 1000) + expiresIn
        })
    );
    const redirects: URL[] = [];
    let navigationCancelled = false;
    const window = Object.assign(new EventTarget(), {
        location: {
            origin: 'https://app.example.com',
            pathname: '/items',
            search: '?page=2',
            href: 'https://app.example.com/items?page=2',
            assign(url: string) {
                redirects.push(new URL(url));
                // The library waits for the page to be shown again, as with the browser's back button.
                if (!navigationCancelled) setImmediate(() => window.dispatchEvent(new Event('pageshow')));
            }
        },
        sessionStorage,
        localStorage: new InMemoryWebStorage()
    });
    Object.assign(window, { self: window });
    const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    Object.assign(globalThis, { window, document });
    const auth = createOidcAuth({ authority: AUTHORITY, clientId: 'my-app', homePath: '/' });
    let ended = 0;
    auth.onSessionEnded(() => ended++);
    return {
        auth,
        sessionStorage,
        redirects,
        ended: () => ended,
        cancelNavigation: () => (navigationCancelled = true),
        async showTab() {
            document.dispatchEvent(new Event('visibilitychange'));
            await new Promise(resolve => setTimeout(resolve, 20));
        }
    };
}

type ApiStatus = number | ((authorization: string | null) => number | Promise<number>);

type ProviderState = 'up' | 'revoked' | 'down' | 'offline';

/** Provider that rotates refresh tokens (each one is accepted once), and an API next to it. */
function mockServers(t: TestContext, initial: ProviderState = 'up') {
    let state = initial;
    let current = 1;
    let renewals = 0;
    let providerDelay: Promise<void> | undefined;
    let apiStatus: ApiStatus = 200;
    const apiCalls: Headers[] = [];
    t.mock.method(globalThis, 'fetch', async (url: string | URL | Request, init?: RequestInit) => {
        if ((url instanceof Request ? url.url : String(url)) === API) {
            const headers = new Headers(init?.headers);
            apiCalls.push(headers);
            return new Response(null, { status: typeof apiStatus === 'number' ? apiStatus : await apiStatus(headers.get('Authorization')) });
        }
        if (String(url).includes('.well-known')) {
            return Response.json({ issuer: AUTHORITY, authorization_endpoint: `${AUTHORITY}/authorize`, token_endpoint: `${AUTHORITY}/token`, end_session_endpoint: `${AUTHORITY}/logout` });
        }
        renewals++;
        await providerDelay;
        if (state === 'offline') throw new TypeError('Failed to fetch');
        if (state === 'down') return Response.json({ error: 'server_error' }, { status: 503 });
        const sent = new URLSearchParams(String(init?.body)).get('refresh_token');
        if (state === 'revoked' || sent !== `refresh-${current}`) return Response.json({ error: 'invalid_grant' }, { status: 400 });
        current++;
        return Response.json({ access_token: `access-${current}`, refresh_token: `refresh-${current}`, token_type: 'Bearer' });
    });
    return {
        renewals: () => renewals,
        apiCalls,
        setProvider: (value: ProviderState) => (state = value),
        holdProvider: (until: Promise<void>) => (providerDelay = until),
        setApiStatus: (value: ApiStatus) => (apiStatus = value)
    };
}

test('concurrent currentUser() calls share one renewal', async t => {
    const servers = mockServers(t);
    const { auth } = openSession();

    const users = await Promise.all([auth.currentUser(), auth.currentUser(), auth.currentUser()]);

    assert.deepEqual(users.map(user => user?.access_token), ['access-2', 'access-2', 'access-2']);
    assert.equal(servers.renewals(), 1);
});

for (const failure of ['offline', 'down'] as const) {
    test(`provider ${failure}: currentUser() rejects, the session is kept and the next call tries again`, async t => {
        const servers = mockServers(t, failure);
        const { auth, ended } = openSession();

        await assert.rejects(auth.currentUser());
        assert.equal(ended(), 0);

        servers.setProvider('up');
        assert.equal((await auth.currentUser())?.access_token, 'access-2');
    });
}

test('invalid_grant ends the session: told once, no further renewal', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, ended } = openSession();

    assert.deepEqual(await Promise.all([auth.currentUser(), auth.currentUser()]), [null, null]);
    assert.equal(await auth.currentUser(), null);

    assert.equal(ended(), 1);
    assert.equal(auth.isSessionEnded(), true);
    assert.equal(servers.renewals(), 1);
});

test('an expired token without a refresh token gives null', async t => {
    const servers = mockServers(t);
    const { auth } = openSession({ refreshToken: '' });

    assert.equal(await auth.currentUser(), null);
    assert.equal(servers.renewals(), 0);
});

test('tab visible again, session revoked: the app is told, then sent to sign in', async t => {
    mockServers(t, 'revoked');
    const { auth, ended, redirects, showTab } = openSession({ expired: false });
    await auth.start();

    await showTab();

    assert.equal(ended(), 1);
    assert.equal(redirects.length, 1);
    assert.equal(redirects[0]?.pathname, '/authorize');
});

test('tab visible again, provider that does not revoke refresh tokens: renewed, nothing shows', async t => {
    const servers = mockServers(t);
    const { auth, ended, redirects, showTab } = openSession({ expired: false });
    await auth.start();

    await showTab();
    await showTab();

    assert.equal((await auth.currentUser())?.access_token, 'access-3');
    assert.equal(servers.renewals(), 2);
    assert.equal(ended(), 0);
    assert.equal(redirects.length, 0);

    // A 401 from the API does not end it either: the provider still renews.
    servers.setApiStatus(401);
    assert.equal((await auth.fetch(API)).status, 401);
    assert.equal(redirects.length, 0);
});

test('tab visible again, provider unreachable: session kept', async t => {
    mockServers(t, 'offline');
    const { auth, ended, redirects, showTab } = openSession({ expired: false });
    await auth.start();

    await showTab();

    assert.equal(ended(), 0);
    assert.equal(redirects.length, 0);
    assert.equal((await auth.currentUser())?.access_token, 'access-1');
});

test('tab visible again without a refresh token: no check', async t => {
    const servers = mockServers(t);
    const { auth, ended, showTab } = openSession({ expired: false, refreshToken: '' });
    await auth.start();

    await showTab();

    assert.equal(servers.renewals(), 0);
    assert.equal(ended(), 0);
});

test('fetch() adds the token and keeps the caller headers', async t => {
    const servers = mockServers(t);
    const { auth, redirects } = openSession({ expired: false });

    const response = await auth.fetch(API, { headers: { Accept: 'text/plain' } });

    assert.equal(response.status, 200);
    assert.equal(servers.apiCalls[0]?.get('Authorization'), 'Bearer access-1');
    assert.equal(servers.apiCalls[0]?.get('Accept'), 'text/plain');
    assert.equal(redirects.length, 0);
});

test('fetch() without a session signs in and does not call the API', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects } = openSession();

    await assert.rejects(auth.fetch(API));

    assert.equal(redirects.length, 1);
    assert.equal(servers.apiCalls.length, 0);
});

test('a 401 just after sign-in, session ended at the provider: signs in', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects, ended, sessionStorage } = openSession({ expired: false });
    sessionStorage.setItem(SIGNED_IN_AT, String(Date.now()));
    servers.setApiStatus(401);

    assert.equal((await auth.fetch(API)).status, 401);

    assert.equal(ended(), 1);
    assert.equal(redirects.length, 1);
    assert.equal(redirects[0]?.pathname, '/authorize');
    assert.equal(servers.apiCalls.length, 1);
});

test('concurrent 401s, session ended: one renewal, one redirect', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects, ended } = openSession({ expired: false });
    servers.setApiStatus(401);

    await Promise.all([auth.fetch(API), auth.fetch(API)]);

    assert.equal(servers.renewals(), 1);
    assert.equal(ended(), 1);
    assert.equal(redirects.length, 1);
});

test('a 401 with a session still alive: renewed and sent once more', async t => {
    const servers = mockServers(t);
    const { auth, redirects, ended } = openSession({ expired: false });
    servers.setApiStatus(authorization => (authorization === 'Bearer access-1' ? 401 : 200));

    const response = await auth.fetch(API, { method: 'POST', body: '{}', headers: { Accept: 'text/plain' } });

    assert.equal(response.status, 200);
    assert.deepEqual(servers.apiCalls.map(headers => headers.get('Authorization')), ['Bearer access-1', 'Bearer access-2']);
    assert.equal(servers.apiCalls[1]?.get('Accept'), 'text/plain');
    assert.equal(redirects.length, 0);
    assert.equal(ended(), 0);
});

test('a 401 that arrives after another request renewed the token: sent again without a second renewal', async t => {
    const servers = mockServers(t);
    const { auth } = openSession({ expired: false });
    const firstIsDone = Promise.withResolvers<void>();
    let stale = 0;
    servers.setApiStatus(async authorization => {
        if (authorization !== 'Bearer access-1') return 200;
        if (++stale > 1) await firstIsDone.promise;
        return 401;
    });

    const first = auth.fetch(API);
    const second = auth.fetch(API);
    assert.equal((await first).status, 200);
    firstIsDone.resolve();

    assert.equal((await second).status, 200);
    assert.equal(servers.renewals(), 1);
    assert.equal(servers.apiCalls.at(-1)?.get('Authorization'), 'Bearer access-2');
});

test('a second 401 after the renewal is returned, without a redirect', async t => {
    const servers = mockServers(t);
    const { auth, redirects, sessionStorage } = openSession({ expired: false });
    sessionStorage.setItem(SIGNED_IN_AT, String(Date.now() - 120_000));
    servers.setApiStatus(401);

    assert.equal((await auth.fetch(API)).status, 401);

    assert.equal(servers.apiCalls.length, 2);
    assert.equal(servers.renewals(), 1);
    assert.equal(redirects.length, 0);
});

for (const failure of ['offline', 'down'] as const) {
    test(`a 401 with the provider ${failure}: returned, session kept`, async t => {
        const servers = mockServers(t, failure);
        const { auth, redirects, ended } = openSession({ expired: false });
        servers.setApiStatus(401);

        assert.equal((await auth.fetch(API)).status, 401);

        assert.equal(servers.apiCalls.length, 1);
        assert.equal(redirects.length, 0);
        assert.equal(ended(), 0);
    });
}

test('a 401 on a body that can be read once is not sent again', async t => {
    const servers = mockServers(t);
    const { auth, redirects } = openSession({ expired: false });
    servers.setApiStatus(401);
    const stream = () => new Blob(['{}']).stream();

    const streamed = await auth.fetch(API, { method: 'POST', body: stream() });
    const request = await auth.fetch(new Request(API, { method: 'POST', body: '{}' }));

    assert.deepEqual([streamed.status, request.status], [401, 401]);
    assert.equal(servers.apiCalls.length, 2);
    assert.equal(redirects.length, 0);
});

test('an app that signs in from onSessionEnded: one redirect', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects } = openSession({ expired: false });
    auth.onSessionEnded(() => void auth.signIn());
    servers.setApiStatus(401);

    await auth.fetch(API);
    assert.equal(redirects.length, 1);

    // Once that redirect is over, signing in works again.
    await auth.signIn();
    assert.equal(redirects.length, 2);
});

test('without a refresh token, concurrent 401s redirect to sign-in once', async t => {
    const servers = mockServers(t);
    const { auth, redirects } = openSession({ expired: false, refreshToken: '' });
    servers.setApiStatus(401);

    await Promise.all([auth.fetch(API), auth.fetch(API)]);

    assert.equal(redirects.length, 1);
    assert.equal(redirects[0]?.pathname, '/authorize');
    assert.equal(servers.renewals(), 0);
});

test('without a refresh token, a 401 just after sign-in is returned, without a redirect loop', async t => {
    const servers = mockServers(t);
    const { auth, redirects, sessionStorage } = openSession({ expired: false, refreshToken: '' });
    sessionStorage.setItem(SIGNED_IN_AT, String(Date.now()));
    servers.setApiStatus(401);

    assert.equal((await auth.fetch(API)).status, 401);
    assert.equal(redirects.length, 0);

    sessionStorage.setItem(SIGNED_IN_AT, String(Date.now() - 120_000));
    await auth.fetch(API);
    assert.equal(redirects.length, 1);
    assert.equal(servers.apiCalls.length, 2);
});

test('token about to expire, provider unreachable: tried once, not every second', async t => {
    t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });
    const servers = mockServers(t, 'offline');
    const { auth, ended } = openSession({ expired: false, expiresIn: 30 });
    await auth.start();

    for (let second = 0; second < 10; second++) {
        t.mock.timers.tick(1000);
        await new Promise(resolve => setTimeout(resolve, 5));
    }

    assert.equal(servers.renewals(), 1);
    assert.equal(ended(), 0);
});

test('token about to expire without a refresh token: no hidden iframe', async t => {
    t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });
    const servers = mockServers(t);
    const { auth, ended } = openSession({ expired: false, refreshToken: '', expiresIn: 30 });
    const createElement = t.mock.fn(() => {
        throw new Error('No iframe expected');
    });
    Object.assign(window, { document: { createElement } });
    await auth.start();

    t.mock.timers.tick(1000);
    await new Promise(resolve => setTimeout(resolve, 20));

    assert.equal(createElement.mock.callCount(), 0);
    assert.equal(servers.renewals(), 0);
    assert.equal(ended(), 0);
});

test('token about to expire, session revoked: signs in', async t => {
    t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });
    mockServers(t, 'revoked');
    const { auth, ended, redirects } = openSession({ expired: false, expiresIn: 30 });
    await auth.start();

    t.mock.timers.tick(1000);
    await new Promise(resolve => setTimeout(resolve, 20));

    assert.equal(ended(), 1);
    assert.equal(redirects.length, 1);
});

test('session refused again right after signing in for that reason: the 401 is returned, without a redirect loop', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects, sessionStorage } = openSession({ expired: false });
    sessionStorage.setItem(SESSION_ENDED_AT, String(Date.now()));
    servers.setApiStatus(401);

    assert.equal((await auth.fetch(API)).status, 401);
    assert.equal(redirects.length, 0);

    // The app can still offer to sign in.
    await auth.signIn();
    assert.equal(redirects.length, 1);
});

test('the sign-in that follows the end of a session is remembered through the callback', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects, sessionStorage } = openSession({ expired: false });
    servers.setApiStatus(401);
    await auth.fetch(API);
    const state = redirects[0]?.searchParams.get('state');
    Object.assign(window.location, { pathname: '/callback', href: `https://app.example.com/callback?code=code-1&state=${state}` });
    const replaceState = t.mock.fn();
    Object.assign(window, { history: { replaceState } });
    const payload = Buffer.from(JSON.stringify({ sub: 'user-1' })).toString('base64url');
    const provider = globalThis.fetch;
    t.mock.method(globalThis, 'fetch', async (url: string | URL | Request, init?: RequestInit) =>
        String(url).endsWith('/token')
            ? Response.json({ access_token: 'access-9', refresh_token: 'refresh-9', id_token: `e30.${payload}.x`, token_type: 'Bearer' })
            : provider(url, init)
    );

    await auth.start();

    assert.equal(replaceState.mock.calls[0]?.arguments[2], '/items?page=2');
    assert.ok(Date.now() - Number(sessionStorage.getItem(SESSION_ENDED_AT)) < 1000);
});

test('session ended twice within a minute, the API having answered in between: signs in each time', async t => {
    const servers = mockServers(t, 'revoked');
    const { auth, redirects, sessionStorage } = openSession({ expired: false });
    sessionStorage.setItem(SESSION_ENDED_AT, String(Date.now()));

    assert.equal((await auth.fetch(API)).status, 200);
    servers.setApiStatus(401);
    await auth.fetch(API);

    assert.equal(redirects.length, 1);
});

test('session ended twice within a minute, the provider having renewed in between: signs in each time', async t => {
    const servers = mockServers(t);
    const { auth, redirects, sessionStorage, showTab } = openSession({ expired: false });
    sessionStorage.setItem(SESSION_ENDED_AT, String(Date.now()));
    await auth.start();
    await showTab();

    servers.setProvider('revoked');
    servers.setApiStatus(401);
    await auth.fetch(API);

    assert.equal(redirects.length, 1);
});

test('tab visible again, session ended twice within a minute: signs in', async t => {
    mockServers(t, 'revoked');
    const { auth, redirects, sessionStorage, showTab } = openSession({ expired: false });
    sessionStorage.setItem(SESSION_ENDED_AT, String(Date.now()));
    await auth.start();

    await showTab();

    assert.equal(redirects.length, 1);
});

test('an API that refuses every token, reloaded from onUserLoaded: no renewal loop', async t => {
    const servers = mockServers(t);
    const { auth, redirects, showTab } = openSession({ expired: false });
    await auth.start();
    servers.setApiStatus(401);
    let reloads = 0;
    auth.onUserLoaded(() => {
        if (++reloads < 10) void auth.fetch(API);
    });

    assert.equal((await auth.fetch(API)).status, 401);
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(servers.renewals(), 1);

    // Signing out from another app is still noticed.
    servers.setProvider('revoked');
    await showTab();
    assert.equal(redirects.length, 1);
});

test('a 401 some time after a renewal that did not help: the provider is asked again', async t => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
    const servers = mockServers(t);
    const { auth, redirects } = openSession({ expired: false });
    servers.setApiStatus(401);
    await auth.fetch(API);

    servers.setProvider('revoked');
    t.mock.timers.tick(11_000);
    await auth.fetch(API);

    assert.equal(servers.renewals(), 2);
    assert.equal(redirects.length, 1);
});

test('an onUserLoaded listener that awaits fetch() does not block the renewal', { timeout: 2000 }, async t => {
    const servers = mockServers(t);
    const { auth } = openSession();
    servers.setApiStatus(401);
    const listened = Promise.withResolvers<number>();
    const unsubscribe = auth.onUserLoaded(async () => {
        listened.resolve((await auth.fetch(API)).status);
    });

    assert.ok(await Promise.race([auth.currentUser(), new Promise(resolve => setTimeout(resolve, 500))]));
    unsubscribe();
    assert.equal(await listened.promise, 401);
});

test('a redirect the user cancelled does not prevent signing in again', async t => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
    mockServers(t);
    const { auth, redirects, cancelNavigation } = openSession({ expired: false });
    cancelNavigation();

    void auth.signIn();
    void auth.signIn();
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(redirects.length, 1);

    t.mock.timers.tick(5000);
    void auth.signIn();
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(redirects.length, 2);
});

test('a GET Request is sent again in browsers without Request.body', async t => {
    const servers = mockServers(t);
    const { auth } = openSession({ expired: false });
    servers.setApiStatus(authorization => (authorization === 'Bearer access-1' ? 401 : 200));
    const withoutBody = (init?: RequestInit) => Object.defineProperty(new Request(API, init), 'body', { value: undefined });

    assert.equal((await auth.fetch(withoutBody())).status, 200);

    servers.setApiStatus(401);
    const calls = servers.apiCalls.length;
    await auth.fetch(withoutBody({ method: 'POST', body: '{}' }));
    assert.equal(servers.apiCalls.length, calls + 1);
});

test('signing out during a renewal: the session does not come back, and nothing signs in', async t => {
    const servers = mockServers(t);
    const { auth, redirects, sessionStorage, showTab } = openSession({ expired: false });
    await auth.start();
    const release = Promise.withResolvers<void>();
    servers.holdProvider(release.promise);
    await showTab();

    const signedOut = auth.signOut();
    setTimeout(release.resolve, 20);
    await signedOut;
    await new Promise(resolve => setTimeout(resolve, 20));

    assert.ok(!sessionStorage.getItem(`oidc.user:${AUTHORITY}:my-app`));
    assert.deepEqual(redirects.map(url => url.pathname), ['/logout']);
});
