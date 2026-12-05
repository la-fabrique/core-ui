import { AppShell } from 'core-ui/AppShell';
import { PageHeading } from 'core-ui/PageHeading';
import { BoxIcon, HomeIcon, SettingsIcon, UsersIcon } from 'lucide-react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/AppShell',
    component: AppShell,
    parameters: { layout: 'fullscreen' }
});

export const Default = meta.story({
    render: () => (
        <AppShell
            title="Back office"
            subtitle="Demo"
            logo={<BoxIcon className="size-4" />}
            home={<a href="#home" />}
            nav={[
                { label: 'Home', icon: <HomeIcon />, link: <a href="#home" />, active: true },
                { label: 'Employees', icon: <UsersIcon />, link: <a href="#employees" />, badge: 3 },
                { label: 'Settings', icon: <SettingsIcon /> }
            ]}
            crumbs={[{ label: 'Home', link: <a href="#home" /> }, { label: 'Dashboard' }]}
            user={{ name: 'Marie Curie', detail: 'marie@example.org' }}
            onLogout={() => {}}
            texts={{
                navigation: 'Navigation',
                otherApps: 'Other apps',
                logout: 'Sign out',
                breadcrumb: 'Breadcrumb',
                toggleMenu: 'Toggle menu',
                menuTitle: 'Menu',
                menuDescription: 'Main navigation'
            }}
        >
            <PageHeading title="Dashboard" lead="Everything at a glance." />
        </AppShell>
    )
});
