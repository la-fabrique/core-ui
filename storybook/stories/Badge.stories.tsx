import { type Tone, ToneBadge } from 'core-ui/ToneBadge';
import { Badge } from 'core-ui/primitives/badge';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Badge',
    component: Badge
});

export const Variants = meta.story({
    render: () => (
        <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="destructive">Destructive</Badge>
            <Badge variant="outline">Outline</Badge>
        </div>
    )
});

export const ToneBadgeStory = meta.type<{ args: { tone: Tone; label: string } }>().story({
    name: 'ToneBadge',
    args: { tone: 'ok', label: 'Running' },
    argTypes: {
        tone: { control: 'select', options: ['ok', 'warn', 'neutral', 'danger'] },
        label: { control: 'text' }
    },
    render: ({ tone, label }) => <ToneBadge tone={tone}>{label}</ToneBadge>
});

export const Tones = meta.story({
    name: 'ToneBadge tones',
    render: () => (
        <div className="flex flex-wrap gap-2">
            <ToneBadge tone="ok">Running</ToneBadge>
            <ToneBadge tone="warn">Degraded</ToneBadge>
            <ToneBadge tone="neutral">Stopped</ToneBadge>
            <ToneBadge tone="danger">Failed</ToneBadge>
        </div>
    )
});
