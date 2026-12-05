import { PageHeading } from 'core-ui/PageHeading';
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

export const Surfaces = meta.story({
    name: 'Surface',
    render: () => (
        <div className="grid max-w-lg gap-3">
            <Surface>A content panel.</Surface>
            <Surface accent>A panel with an accent.</Surface>
        </div>
    )
});
