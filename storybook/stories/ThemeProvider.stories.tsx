import { Button } from 'core-ui/primitives/button';
import { type Theme, ThemeProvider, useTheme } from 'core-ui/ThemeProvider';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/ThemeProvider'
});

const THEMES: Theme[] = ['light', 'dark', 'system'];

function ThemeState() {
    const { theme, resolvedTheme, setTheme } = useTheme();
    return (
        <div className="grid justify-items-center gap-3 text-sm">
            <div className="flex gap-2">
                {THEMES.map(choice => (
                    <Button key={choice} variant={choice === theme ? 'default' : 'outline'} aria-pressed={choice === theme} onClick={() => setTheme(choice)}>
                        {choice}
                    </Button>
                ))}
            </div>
            <p>
                <code>theme</code>: {theme}, <code>resolvedTheme</code>: {resolvedTheme}
            </p>
        </div>
    );
}

export const Default = meta.type<{ args: { defaultTheme: Theme; storageKey: string } }>().story({
    // The ThemeProvider owns the theme here, as in an app: the toolbar doesn't apply.
    parameters: { ownTheme: true },
    args: { defaultTheme: 'system', storageKey: 'core-ui-storybook-theme-provider' },
    argTypes: {
        defaultTheme: { control: 'select', options: THEMES, description: 'Theme until the user chooses one' },
        storageKey: { control: 'text', description: '`localStorage` key of the choice; a new key forgets it' }
    },
    render: ({ defaultTheme, storageKey }) => (
        // `key` restarts the provider when a prop changes: both are read when it mounts.
        <ThemeProvider key={`${defaultTheme}-${storageKey}`} defaultTheme={defaultTheme} storageKey={storageKey}>
            <ThemeState />
        </ThemeProvider>
    )
});
