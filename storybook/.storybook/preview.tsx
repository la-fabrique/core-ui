import { definePreview } from '@storybook/react-vite';
import { useEffect, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import './storybook.css';

const darkQuery = '(prefers-color-scheme: dark)';

function subscribeToSystemTheme(onChange: () => void) {
    const mql = window.matchMedia(darkQuery);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
}

// Same switch as ThemeProvider (the `dark` class on <html>), driven by the toolbar rather than by a stored choice.
function ThemeClass({ theme, children }: { theme: unknown; children: ReactNode }) {
    const systemDark = useSyncExternalStore(subscribeToSystemTheme, () => window.matchMedia(darkQuery).matches);
    const dark = theme === 'dark' || (theme === 'system' && systemDark);
    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', dark);
        return () => root.classList.remove('dark');
    }, [dark]);
    return children;
}

export default definePreview({
    addons: [],
    parameters: {
        layout: 'centered'
    },
    globalTypes: {
        theme: {
            description: 'Theme',
            toolbar: {
                title: 'Theme',
                icon: 'mirror',
                items: [
                    { value: 'light', title: 'Light', icon: 'sun' },
                    { value: 'dark', title: 'Dark', icon: 'moon' },
                    { value: 'system', title: 'System', icon: 'browser' }
                ],
                dynamicTitle: true
            }
        }
    },
    initialGlobals: {
        theme: 'light'
    },
    decorators: [
        // A story with its own ThemeProvider (`ownTheme`) sets the class itself: two owners would overwrite each other.
        (Story, { globals, parameters }) =>
            parameters.ownTheme === true ? (
                <Story />
            ) : (
                <ThemeClass theme={globals.theme}>
                    <Story />
                </ThemeClass>
            )
    ]
});
