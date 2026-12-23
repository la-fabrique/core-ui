import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { themeScript } from '../src/theme-script/theme-script.js';
import type { ThemeScriptOptions } from '../src/theme-script/theme-script.js';
import { themeScriptPlugin } from '../src/theme-script/vite.js';

function run({ options, stored = {}, systemDark = false, storageBlocked = false }: {
    options?: ThemeScriptOptions;
    stored?: Record<string, string>;
    systemDark?: boolean;
    storageBlocked?: boolean;
}) {
    const classes = new Set<string>();
    const dataset: Record<string, string> = {};
    runInNewContext(themeScript(options), {
        document: { documentElement: { dataset, classList: classes } },
        matchMedia: () => ({ matches: systemDark }),
        localStorage: {
            getItem(key: string) {
                if (storageBlocked) {
                    throw new Error('storage is disabled');
                }
                return stored[key] ?? null;
            }
        }
    });
    return { dark: classes.has('dark'), dataset };
}

describe('themeScript', () => {
    test('follows the system until the user chooses', () => {
        assert.equal(run({ systemDark: true }).dark, true);
        assert.equal(run({ systemDark: false }).dark, false);
    });

    test('applies the stored choice over the system and the default', () => {
        assert.equal(run({ stored: { theme: 'dark' } }).dark, true);
        assert.equal(run({ stored: { theme: 'light' }, systemDark: true, options: { defaultTheme: 'dark' } }).dark, false);
        assert.equal(run({ stored: { theme: 'system' }, options: { defaultTheme: 'dark' } }).dark, false);
    });

    test('uses the storage key and default theme of the app', () => {
        const options = { storageKey: 'my-theme', defaultTheme: 'light' } as const;
        assert.equal(run({ options, stored: { 'my-theme': 'dark' } }).dark, true);
        assert.equal(run({ options, stored: { theme: 'dark' }, systemDark: true }).dark, false);
    });

    test('counts an unknown stored value as the default', () => {
        assert.equal(run({ stored: { theme: 'blue' }, systemDark: true }).dark, true);
        assert.equal(run({ stored: { theme: 'blue' }, options: { defaultTheme: 'dark' } }).dark, true);
    });

    test('applies the default when storage is disabled', () => {
        assert.equal(run({ storageBlocked: true, systemDark: true }).dark, true);
    });

    test('leaves its settings on the page for ThemeProvider', () => {
        assert.deepEqual(run({}).dataset, { themeStorageKey: 'theme', themeDefault: 'system' });
        assert.deepEqual(run({ options: { storageKey: 'k', defaultTheme: 'dark' } }).dataset, { themeStorageKey: 'k', themeDefault: 'dark' });
    });

    test('keeps a storage key from closing the script element', () => {
        const storageKey = '</script>"';
        assert.ok(!themeScript({ storageKey }).includes('</script>'));
        assert.equal(run({ options: { storageKey } }).dataset.themeStorageKey, storageKey);
    });
});

test('themeScriptPlugin puts the script first in the head', () => {
    const options = { storageKey: 'my-theme' };
    assert.deepEqual(themeScriptPlugin(options).transformIndexHtml(), [{ tag: 'script', children: themeScript(options), injectTo: 'head-prepend' }]);
});
