import { EmptyState, ErrorAlert, Loading, Notice } from 'core-ui/Feedback';
import { Button } from 'core-ui/primitives/button';
import { Card, CardContent, CardHeader, CardTitle } from 'core-ui/primitives/card';
import { BotIcon, PlusIcon, WrenchIcon } from 'lucide-react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/Feedback',
    parameters: { layout: 'padded' }
});

export const Notices = meta.story({
    render: () => (
        <div className="grid max-w-lg gap-3">
            <Notice>Default notice.</Notice>
            <Notice tone="success">Changes saved.</Notice>
            <Notice tone="warning">The quota is almost reached.</Notice>
            <Notice tone="info">A new version is available.</Notice>
            <ErrorAlert>The server did not answer.</ErrorAlert>
        </div>
    )
});

export const LoadingState = meta.story({
    name: 'Loading',
    render: () => <Loading>Loading…</Loading>
});

export const Empty = meta.story({
    name: 'EmptyState',
    render: () => (
        <EmptyState
            icon={<BotIcon />}
            title="No agent yet"
            description="Describe your first agent to the assistant: it builds it for you."
            action={
                <Button>
                    <PlusIcon />
                    Describe an agent
                </Button>
            }
        />
    )
});

export const EmptyTitleOnly = meta.story({
    name: 'EmptyState, title only',
    render: () => <EmptyState title="Nothing to show" />
});

export const EmptyInCard = meta.story({
    name: 'EmptyState in a card',
    render: () => (
        <Card className="max-w-sm">
            <CardHeader>
                <CardTitle>Tools</CardTitle>
            </CardHeader>
            <CardContent>
                <EmptyState
                    size="sm"
                    icon={<WrenchIcon />}
                    title="No tool linked"
                    description="Link a tool so this agent can act."
                    action={
                        <Button variant="outline" size="sm">
                            Link a tool
                        </Button>
                    }
                />
            </CardContent>
        </Card>
    )
});
