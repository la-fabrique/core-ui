// Plain JavaScript with a hand-written .d.ts: build configurations load this file through Node, which refuses TypeScript in node_modules.

export const DEFAULT_THEME = 'system';
export const DEFAULT_STORAGE_KEY = 'theme';

// `<` is escaped so that no value can close the script element.
const literal = value => JSON.stringify(value).replaceAll('<', '\\u003c');

// Written as text rather than read from a function's source, which a bundler may rewrite with helpers missing from the page.
// The settings are left on <html> for ThemeProvider, so that an app writes them once.
export function themeScript({ storageKey = DEFAULT_STORAGE_KEY, defaultTheme = DEFAULT_THEME } = {}) {
    return `(function (storageKey, defaultTheme) {
    var root = document.documentElement;
    root.dataset.themeStorageKey = storageKey;
    root.dataset.themeDefault = defaultTheme;
    var theme = null;
    try {
        theme = localStorage.getItem(storageKey);
    } catch (error) {}
    if (theme !== 'light' && theme !== 'dark' && theme !== 'system') {
        theme = defaultTheme;
    }
    if (theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)) {
        root.classList.add('dark');
    }
})(${literal(storageKey)}, ${literal(defaultTheme)});`;
}
