import { AppShell } from 'core-ui/AppShell';
import { PageBody } from 'core-ui/PageBody';
import { PageHeading } from 'core-ui/PageHeading';
import { Surface } from 'core-ui/Surface';
import { BoxIcon, HomeIcon, SettingsIcon, UsersIcon } from 'lucide-react';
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

const SECTION_NAMES = ['Overview', 'Activity', 'Members', 'Usage', 'Billing', 'Integrations', 'Audit log', 'Security', 'Exports', 'Archive'];

export const Default = meta.type<{ args: AppShellArgs }>().story({
    args: {
        title: 'Back office',
        subtitle: 'Demo',
        content: 'scroll',
        sections: 6
    },
    argTypes: {
        title: { control: 'text' },
        subtitle: { control: 'text' },
        content: { control: 'select', options: ['flow', 'scroll'] },
        sections: { control: { type: 'range', min: 0, max: SECTION_NAMES.length } }
    },
    render: ({ title, subtitle, content, sections }) => (
        <AppShell title={title} subtitle={subtitle || undefined} {...SHELL} content={content}>
            <PageBody>
                <PageHeading title="Dashboard" lead="Everything at a glance." />
                {SECTION_NAMES.slice(0, sections).map(name => (
                    <Surface key={name} title={name} lead="A section tall enough to make the page scroll.">
                        <div className="h-32 rounded-lg bg-muted" />
                    </Surface>
                ))}
            </PageBody>
        </AppShell>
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
