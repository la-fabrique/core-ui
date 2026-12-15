import { EmptyState, ErrorAlert, Loading, Notice } from 'core-ui/Feedback';
import { Button } from 'core-ui/primitives/button';
import { Card, CardContent, CardHeader, CardTitle } from 'core-ui/primitives/card';
import { BotIcon, PlusIcon, RefreshCwIcon, WifiOffIcon, WrenchIcon } from 'lucide-react';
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

// `default` keeps the tone's icon; `none` passes `icon={null}`.
const ALERT_ICONS = { default: undefined, none: null, 'wifi-off': <WifiOffIcon /> };
const ALERT_ACTIONS = {
    none: null,
    retry: (
        <Button variant="outline" size="sm">
            <RefreshCwIcon />
            Retry
        </Button>
    ),
    link: (
        <a href="#status" className="text-sm underline underline-offset-3">
            See the status page
        </a>
    )
};

type AlertArgs = {
    tone: 'error' | 'default' | 'success' | 'warning' | 'info';
    title: string;
    description: string;
    icon: keyof typeof ALERT_ICONS;
    action: keyof typeof ALERT_ACTIONS;
};

export const AlertProps = meta.type<{ args: AlertArgs }>().story({
    name: 'ErrorAlert and Notice props',
    args: {
        tone: 'error',
        title: 'The agents cannot be shown',
        description: 'factory-api did not answer in time.',
        icon: 'default',
        action: 'retry'
    },
    argTypes: {
        tone: { control: 'select', options: ['error', 'default', 'success', 'warning', 'info'] },
        title: { control: 'text' },
        description: { control: 'text' },
        icon: { control: 'select', options: Object.keys(ALERT_ICONS) },
        action: { control: 'select', options: Object.keys(ALERT_ACTIONS) }
    },
    render: ({ tone, title, description, icon, action }) => {
        const props = { title, description, icon: ALERT_ICONS[icon], action: ALERT_ACTIONS[action] };
        return <div className="max-w-lg">{tone === 'error' ? <ErrorAlert {...props} /> : <Notice tone={tone} {...props} />}</div>;
    }
});

export const LoadingState = meta.story({
    name: 'Loading',
    render: () => <Loading>Loading…</Loading>
});

// Any node fits `icon` and `action`: the story offers a few to compare.
const ICONS = { none: null, bot: <BotIcon />, wrench: <WrenchIcon /> };
const ACTIONS = {
    none: null,
    button: (
        <Button>
            <PlusIcon />
            Describe an agent
        </Button>
    ),
    outline: <Button variant="outline">Import an agent</Button>
};

type EmptyArgs = { title: string; description: string; icon: keyof typeof ICONS; action: keyof typeof ACTIONS; size: 'default' | 'sm' };

export const Empty = meta.type<{ args: EmptyArgs }>().story({
    name: 'EmptyState',
    args: {
        title: 'No agent yet',
        description: 'Describe your first agent to the assistant: it builds it for you.',
        icon: 'bot',
        action: 'button',
        size: 'default'
    },
    argTypes: {
        title: { control: 'text' },
        description: { control: 'text' },
        icon: { control: 'select', options: Object.keys(ICONS) },
        action: { control: 'select', options: Object.keys(ACTIONS) },
        size: { control: 'select', options: ['default', 'sm'] }
    },
    render: ({ title, description, icon, action, size }) => (
        <EmptyState size={size} icon={ICONS[icon]} title={title} description={description} action={ACTIONS[action]} />
    )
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
