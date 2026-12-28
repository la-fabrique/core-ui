import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { InMemoryWebStorage } from 'oidc-client-ts';
import { createOidcAuth } from '../src/auth/oidc.ts';

const AUTHORITY = 'https://sso.example.com';
const API = 'https://api.example.com/items';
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
    const window = Object.assign(new EventTarget(), {
        location: {
            origin: 'https://app.example.com',
            pathname: '/items',
            search: '?page=2',
            href: 'https://app.example.com/items?page=2',
            assign(url: string) {
                redirects.push(new URL(url));
                // The library waits for the page to be shown again, as with the browser's back button.
                setImmediate(() => window.dispatchEvent(new Event('pageshow')));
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
        async showTab() {
            document.dispatchEvent(new Event('visibilitychange'));
            await new Promise(resolve => setTimeout(resolve, 20));
        }
    };
}

type ProviderState = 'up' | 'revoked' | 'down' | 'offline';

/** Provider that rotates refresh tokens (each one is accepted once), and an API next to it. */
function mockServers(t: TestContext, initial: ProviderState = 'up') {
    let state = initial;
    let current = 1;
    let renewals = 0;
    let apiStatus = 200;
    const apiCalls: Headers[] = [];
    t.mock.method(globalThis, 'fetch', async (url: string | URL | Request, init?: RequestInit) => {
        if (String(url) === API) {
            apiCalls.push(new Headers(init?.headers));
            return new Response(null, { status: apiStatus });
        }
        if (String(url).includes('.well-known')) {
            return Response.json({ issuer: AUTHORITY, authorization_endpoint: `${AUTHORITY}/authorize`, token_endpoint: `${AUTHORITY}/token` });
        }
        renewals++;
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
        setApiStatus: (value: number) => (apiStatus = value)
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

test('tab visible again, session revoked: the app is told and the page stays', async t => {
    mockServers(t, 'revoked');
    const { auth, ended, redirects, showTab } = openSession({ expired: false });
    await auth.start();

    await showTab();

    assert.equal(ended(), 1);
    assert.equal(redirects.length, 0);
    assert.equal((await auth.currentUser())?.access_token, 'access-1');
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

    // The API is then the one that ends it.
    servers.setApiStatus(401);
    await auth.fetch(API);
    assert.equal(redirects.length, 1);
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

test('concurrent 401s redirect to sign-in once', async t => {
    const servers = mockServers(t);
    const { auth, redirects } = openSession({ expired: false });
    servers.setApiStatus(401);

    await Promise.all([auth.fetch(API), auth.fetch(API)]);

    assert.equal(redirects.length, 1);
    assert.equal(redirects[0]?.pathname, '/authorize');
});

test('a 401 just after sign-in is returned, without a redirect loop', async t => {
    const servers = mockServers(t);
    const { auth, redirects, sessionStorage } = openSession({ expired: false });
    sessionStorage.setItem(SIGNED_IN_AT, String(Date.now()));
    servers.setApiStatus(401);

    assert.equal((await auth.fetch(API)).status, 401);
    assert.equal(redirects.length, 0);

    sessionStorage.setItem(SIGNED_IN_AT, String(Date.now() - 120_000));
    await auth.fetch(API);
    assert.equal(redirects.length, 1);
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
