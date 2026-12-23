import type { ThemeScriptOptions } from './theme-script.js';

/** Vite plugin adding the theme script to `index.html`. */
export function themeScriptPlugin(options?: ThemeScriptOptions): {
    name: string;
    transformIndexHtml: () => { tag: string; children: string; injectTo: 'head-prepend' }[];
};
