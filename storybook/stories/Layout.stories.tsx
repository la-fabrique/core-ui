import { PageBody } from 'core-ui/PageBody';
import { PageHeading } from 'core-ui/PageHeading';
import { SectionHeading } from 'core-ui/SectionHeading';
import { StatTile } from 'core-ui/StatTile';
import { Surface } from 'core-ui/Surface';
import { Button } from 'core-ui/primitives/button';
import { UsersIcon } from 'lucide-react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/Layout',
    parameters: { layout: 'padded' }
});

export const Heading = meta.story({
    name: 'PageHeading',
    render: () => (
        <PageHeading title="Employees" lead="Everyone with access to the platform.">
            <Button>Invite</Button>
        </PageHeading>
    )
});

export const Body = meta.story({
    name: 'PageBody',
    render: () => (
        <PageBody>
            <PageHeading title="Employees" lead="Everyone with access to the platform.">
                <Button>Invite</Button>
            </PageHeading>
            <Surface title="Pending invitations" lead="Sent in the last 30 days." />
            <Surface title="Members" lead="People who signed in at least once." />
        </PageBody>
    )
});

const SECTION_ACTIONS = {
    none: null,
    button: (
        <Button variant="outline" size="sm">
            See all
        </Button>
    ),
    link: <a href="#section">See all</a>
};

type SectionHeadingArgs = {
    title: string;
    lead: string;
    level: 'h2' | 'h3' | 'h4';
    action: keyof typeof SECTION_ACTIONS;
};

export const Section = meta.type<{ args: SectionHeadingArgs }>().story({
    name: 'SectionHeading',
    args: {
        title: "Your agents' journey",
        lead: 'From the first description to the chat.',
        level: 'h2',
        action: 'button'
    },
    argTypes: {
        title: { control: 'text' },
        lead: { control: 'text' },
        level: { control: 'select', options: ['h2', 'h3', 'h4'] },
        action: { control: 'select', options: Object.keys(SECTION_ACTIONS) }
    },
    render: ({ title, lead, level, action }) => (
        <SectionHeading className="max-w-2xl" title={title} lead={lead || undefined} level={level}>
            {SECTION_ACTIONS[action]}
        </SectionHeading>
    )
});

export const Tiles = meta.story({
    name: 'StatTile',
    render: () => (
        <div className="grid max-w-2xl gap-3 sm:grid-cols-3">
            <StatTile label="Employees" value="128" detail="+4 this month" icon={<UsersIcon />} />
            <StatTile label="Open requests" value="7" />
            <StatTile label="Linked tile" value="12" render={<a href="#tile" />} />
        </div>
    )
});

type SurfaceArgs = {
    title: string;
    lead: string;
    accent: boolean;
};

export const Surfaces = meta.type<{ args: SurfaceArgs }>().story({
    name: 'Surface',
    args: {
        title: 'Tools',
        lead: 'What your agents can use.',
        accent: false
    },
    argTypes: {
        title: { control: 'text', description: 'Empty for a panel without a heading' },
        lead: { control: 'text' },
        accent: { control: 'boolean' }
    },
    render: ({ title, lead, accent }) => (
        <Surface className="max-w-lg" title={title || undefined} lead={lead || undefined} accent={accent}>
            A content panel.
        </Surface>
    )
});

export const SurfaceWithActions = meta.story({
    name: 'Surface with actions',
    render: () => (
        <Surface className="max-w-lg" aria-labelledby="journey-title">
            <SectionHeading id="journey-title" title="Your agents' journey" lead="From the first description to the chat.">
                <Button variant="outline" size="sm">
                    See all
                </Button>
            </SectionHeading>
            A content panel.
        </Surface>
    )
});
