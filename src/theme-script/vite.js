import { themeScript } from './theme-script.js';

export function themeScriptPlugin(options) {
    return {
        name: 'core-ui:theme-script',
        transformIndexHtml: () => [{ tag: 'script', children: themeScript(options), injectTo: 'head-prepend' }]
    };
}
