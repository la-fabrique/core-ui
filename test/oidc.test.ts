import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InMemoryWebStorage } from 'oidc-client-ts';
import { createOidcAuth } from '../src/auth/oidc.ts';

const AUTHORITY = 'https://sso.example.com';

function openExpiredSession() {
    const sessionStorage = new InMemoryWebStorage();
    sessionStorage.setItem(
        `oidc.user:${AUTHORITY}:my-app`,
        JSON.stringify({
            access_token: 'expired',
            refresh_token: 'refresh-1',
            token_type: 'Bearer',
            scope: 'openid',
            profile: { sub: 'user-1' },
            expires_at: 1
        })
    );
    Object.assign(globalThis, {
        window: { location: { origin: 'https://app.example.com' }, sessionStorage, localStorage: new InMemoryWebStorage() }
    });
    return createOidcAuth({ authority: AUTHORITY, clientId: 'my-app', homePath: '/' });
}

/** Provider that rotates refresh tokens: each one is accepted once. */
function mockProvider(t: { mock: typeof import('node:test').mock }) {
    let current = 1;
    let available = true;
    let renewals = 0;
    t.mock.method(globalThis, 'fetch', async (url: string | URL | Request, init?: RequestInit) => {
        if (String(url).includes('.well-known')) {
            return Response.json({ issuer: AUTHORITY, token_endpoint: `${AUTHORITY}/token` });
        }
        renewals++;
        const sent = new URLSearchParams(String(init?.body)).get('refresh_token');
        if (!available || sent !== `refresh-${current}`) return Response.json({ error: 'invalid_grant' }, { status: 400 });
        current++;
        return Response.json({ access_token: `access-${current}`, refresh_token: `refresh-${current}`, token_type: 'Bearer' });
    });
    return { renewals: () => renewals, setAvailable: (value: boolean) => (available = value) };
}

test('concurrent currentUser() calls share one renewal', async t => {
    const provider = mockProvider(t);
    const auth = openExpiredSession();

    const users = await Promise.all([auth.currentUser(), auth.currentUser(), auth.currentUser()]);

    assert.deepEqual(users.map(user => user?.access_token), ['access-2', 'access-2', 'access-2']);
    assert.equal(provider.renewals(), 1);
});

test('a failed renewal gives null and the next call tries again', async t => {
    const provider = mockProvider(t);
    const auth = openExpiredSession();

    provider.setAvailable(false);
    assert.deepEqual(await Promise.all([auth.currentUser(), auth.currentUser()]), [null, null]);

    provider.setAvailable(true);
    assert.equal((await auth.currentUser())?.access_token, 'access-2');
});
