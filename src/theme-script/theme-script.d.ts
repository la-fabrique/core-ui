// Imports nothing: an app's build configuration is often type-checked without DOM or JSX.

export type Theme = 'light' | 'dark' | 'system';

export type ThemeScriptOptions = {
    /** `localStorage` key of the user's choice, `theme` by default. */
    storageKey?: string;
    /** Theme until the user chooses one, `system` by default. */
    defaultTheme?: Theme;
};

export const DEFAULT_THEME: Theme;
export const DEFAULT_STORAGE_KEY: string;

/** Text of the inline script to run in `<head>`, so that a dark page is dark from its first paint. */
export function themeScript(options?: ThemeScriptOptions): string;
