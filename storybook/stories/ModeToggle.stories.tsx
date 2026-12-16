import { ModeToggle } from 'core-ui/ModeToggle';
import { ThemeProvider } from 'core-ui/ThemeProvider';
import type { Theme } from 'core-ui/ThemeProvider';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/ModeToggle'
});

type ModeToggleArgs = {
    defaultTheme: Theme;
    toggle: string;
    light: string;
    dark: string;
    system: string;
};

export const Toggle = meta.type<{ args: ModeToggleArgs }>().story({
    name: 'ModeToggle',
    // The ThemeProvider owns the theme here, as in an app: the toolbar doesn't apply.
    parameters: { ownTheme: true },
    args: {
        defaultTheme: 'system',
        toggle: 'Toggle theme',
        light: 'Light',
        dark: 'Dark',
        system: 'System'
    },
    argTypes: {
        defaultTheme: { control: 'select', options: ['light', 'dark', 'system'], description: "ThemeProvider's theme until the user chooses one" },
        toggle: { control: 'text', description: 'Accessible name of the icon button' },
        light: { control: 'text' },
        dark: { control: 'text' },
        system: { control: 'text' }
    },
    render: ({ defaultTheme, ...texts }) => (
        // `key` restarts the provider when `defaultTheme` changes; a choice already stored still wins, as in an app.
        <ThemeProvider key={defaultTheme} defaultTheme={defaultTheme} storageKey="core-ui-storybook-theme">
            <ModeToggle texts={texts} />
        </ThemeProvider>
    )
});
