import { AppShell } from 'core-ui/AppShell';
import { PageBody } from 'core-ui/PageBody';
import { PageHeading } from 'core-ui/PageHeading';
import { Surface } from 'core-ui/Surface';
import { ThemeProvider } from 'core-ui/ThemeProvider';
import { Button } from 'core-ui/primitives/button';
import { BoxIcon, HomeIcon, SettingsIcon, UsersIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/AppShell',
    parameters: { layout: 'fullscreen' }
});

type AppShellArgs = {
    title: string;
    subtitle: string;
    content: 'flow' | 'scroll';
    sections: number;
    headerEnd: ReactNode;
    themeButton: boolean;
};

const SHELL = {
    logo: <BoxIcon className="size-4" />,
    home: <a href="#home" />,
    nav: [
        { label: 'Home', icon: <HomeIcon />, link: <a href="#home" />, active: true },
        { label: 'Employees', icon: <UsersIcon />, link: <a href="#employees" />, badge: 3 },
        { label: 'Settings', icon: <SettingsIcon /> }
    ],
    crumbs: [{ label: 'Home', link: <a href="#home" /> }, { label: 'Dashboard' }],
    user: { name: 'Marie Curie', detail: 'marie@example.org' },
    onLogout: () => {},
    texts: {
        navigation: 'Navigation',
        otherApps: 'Other apps',
        logout: 'Sign out',
        breadcrumb: 'Breadcrumb',
        toggleMenu: 'Toggle menu',
        menuTitle: 'Menu',
        menuDescription: 'Main navigation'
    }
};

const THEME_TEXTS = { toggle: 'Toggle theme', light: 'Light', dark: 'Dark', system: 'System' };

const SECTION_NAMES = ['Overview', 'Activity', 'Members', 'Usage', 'Billing', 'Integrations', 'Audit log', 'Security', 'Exports', 'Archive'];

export const Default = meta.type<{ args: AppShellArgs }>().story({
    // The ThemeProvider owns the theme here, as in an app: the toolbar doesn't apply.
    parameters: { ownTheme: true },
    args: {
        title: 'Back office',
        subtitle: 'Demo',
        content: 'scroll',
        sections: 6,
        headerEnd: 'none',
        themeButton: true
    },
    argTypes: {
        title: { control: 'text' },
        subtitle: { control: 'text' },
        content: { control: 'select', options: ['flow', 'scroll'] },
        sections: { control: { type: 'range', min: 0, max: SECTION_NAMES.length } },
        headerEnd: { control: 'select', options: ['none', 'button'], mapping: { none: undefined, button: <Button size="sm">New</Button> } },
        themeButton: { control: 'boolean', description: 'Gives `texts.theme`, which shows the theme button' }
    },
    render: ({ title, subtitle, content, sections, headerEnd, themeButton }) => (
        <ThemeProvider storageKey="core-ui-storybook-theme">
            <AppShell
                title={title}
                subtitle={subtitle || undefined}
                {...SHELL}
                content={content}
                headerEnd={headerEnd}
                texts={{ ...SHELL.texts, theme: themeButton ? THEME_TEXTS : undefined }}
            >
                <PageBody>
                    <PageHeading title="Dashboard" lead="Everything at a glance." />
                    {SECTION_NAMES.slice(0, sections).map(name => (
                        <Surface key={name} title={name} lead="A section tall enough to make the page scroll.">
                            <div className="h-32 rounded-lg bg-muted" />
                        </Surface>
                    ))}
                </PageBody>
            </AppShell>
        </ThemeProvider>
    )
});

const MESSAGES = Array.from({ length: 30 }, (_, i) => ({ id: i, text: `Message ${i + 1}` }));

/** A screen that fits the height and scrolls inside one region only. */
export const FillHeight = meta.story({
    render: () => (
        <AppShell title="Back office" {...SHELL} content="scroll">
            <PageBody className="min-h-0">
                <PageHeading title="Chat" lead="Only the conversation scrolls." />
                <Surface className="min-h-0 flex-1 overflow-y-auto">
                    {MESSAGES.map(message => (
                        <p key={message.id}>{message.text}</p>
                    ))}
                </Surface>
            </PageBody>
        </AppShell>
    )
});
