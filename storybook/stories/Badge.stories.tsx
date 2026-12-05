import { ToneBadge } from 'core-ui/ToneBadge';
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

export const Tones = meta.story({
    name: 'ToneBadge',
    render: () => (
        <div className="flex flex-wrap gap-2">
            <ToneBadge tone="ok">Running</ToneBadge>
            <ToneBadge tone="warn">Degraded</ToneBadge>
            <ToneBadge tone="neutral">Stopped</ToneBadge>
            <ToneBadge tone="danger">Failed</ToneBadge>
        </div>
    )
});
