import type { ComponentProps } from 'react';
import { Badge } from './primitives/badge.tsx';

export type Tone = 'ok' | 'warn' | 'neutral' | 'danger';

const VARIANT = { ok: 'success', warn: 'warning', neutral: 'secondary', danger: 'destructive' } as const;

/** Status badge: color reinforces the status, the text must still convey it on its own. */
export function ToneBadge({ tone, ...props }: { tone: Tone } & Omit<ComponentProps<typeof Badge>, 'variant'>) {
    return <Badge variant={VARIANT[tone]} {...props} />;
}
