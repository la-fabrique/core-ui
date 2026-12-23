import { createContext, use, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_STORAGE_KEY, DEFAULT_THEME } from './theme-script/theme-script.js';
import type { Theme } from './theme-script/theme-script.js';

export type { Theme };

type ThemeState = {
    /** The user's choice, `system` included. */
    theme: Theme;
    /** The theme actually shown, `system` resolved. */
    resolvedTheme: 'light' | 'dark';
    setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeState | null>(null);

const darkQuery = '(prefers-color-scheme: dark)';

function subscribeToSystemTheme(onChange: () => void) {
    const mql = window.matchMedia(darkQuery);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
}

function isSystemDark() {
    return window.matchMedia(darkQuery).matches;
}

export function isTheme(value: unknown): value is Theme {
    return value === 'light' || value === 'dark' || value === 'system';
}

// Left on <html> by the theme script, when the app uses it.
function readPageSettings() {
    const { themeStorageKey, themeDefault } = typeof document === 'undefined' ? {} : document.documentElement.dataset;
    return {
        storageKey: themeStorageKey ?? DEFAULT_STORAGE_KEY,
        defaultTheme: isTheme(themeDefault) ? themeDefault : DEFAULT_THEME
    };
}

// localStorage throws when storage is disabled (some private modes): the choice is then not kept.
function readStoredTheme(storageKey: string) {
    try {
        const stored = localStorage.getItem(storageKey);
        return isTheme(stored) ? stored : undefined;
    } catch {
        return undefined;
    }
}

function storeTheme(storageKey: string, theme: Theme) {
    try {
        localStorage.setItem(storageKey, theme);
    } catch {
        // The theme still applies for this page.
    }
}

/** Applies the light, dark or system theme to the page and remembers the user's choice. */
export function ThemeProvider({
    defaultTheme,
    storageKey,
    children
}: {
    /** Theme until the user chooses one: the theme script's by default, otherwise `system`. */
    defaultTheme?: Theme;
    /** `localStorage` key of the choice: the theme script's by default, otherwise `theme`. */
    storageKey?: string;
    children: ReactNode;
}) {
    const [pageSettings] = useState(readPageSettings);
    const choiceKey = storageKey ?? pageSettings.storageKey;
    const [theme, setThemeState] = useState<Theme>(() => readStoredTheme(choiceKey) ?? defaultTheme ?? pageSettings.defaultTheme);
    const systemDark = useSyncExternalStore(subscribeToSystemTheme, isSystemDark, () => false);
    const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', resolvedTheme === 'dark');
        return () => root.classList.remove('dark');
    }, [resolvedTheme]);

    function setTheme(next: Theme) {
        storeTheme(choiceKey, next);
        setThemeState(next);
    }

    return <ThemeContext value={{ theme, resolvedTheme, setTheme }}>{children}</ThemeContext>;
}

/** The current theme and its setter, inside a ThemeProvider. */
export function useTheme() {
    const state = use(ThemeContext);
    if (!state) {
        throw new Error('useTheme must be used inside a ThemeProvider.');
    }
    return state;
}
