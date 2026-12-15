import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Meter, MeterLabel, MeterTrack, MeterValue } from './primitives/meter.tsx';
import type { Tone } from './ToneBadge.tsx';

export type ScorePart = { value: number; tone: Tone };

const FILL = {
    ok: 'bg-success',
    warn: 'bg-warning',
    neutral: 'bg-muted-foreground/60',
    danger: 'bg-destructive'
} satisfies Record<Tone, string>;

const scoreMeterVariants = cva('', {
    variants: {
        size: {
            default: '',
            sm: 'flex-nowrap gap-x-2 text-xs **:data-[slot=meter-label]:text-xs **:data-[slot=meter-value]:order-last **:data-[slot=meter-value]:ml-0 **:data-[slot=meter-value]:text-xs'
        }
    },
    defaultVariants: { size: 'default' }
});

const trackVariants = cva('gap-0.5', {
    variants: {
        size: {
            default: '',
            // A table cell sizes to its content: the compact track needs a width of its own.
            sm: 'h-1.5 w-16 shrink-0'
        }
    },
    defaultVariants: { size: 'default' }
});

// Parts beyond `max` are cut so the bar never overflows, whatever the app sends.
function toShares(parts: ScorePart[], max: number) {
    return parts.reduce<{ tone: Tone; share: number }[]>((shares, part) => {
        const used = shares.reduce((sum, { share }) => sum + share, 0);
        const share = max > 0 ? Math.min((Math.max(part.value, 0) / max) * 100, 100 - used) : 0;
        return [...shares, { tone: part.tone, share }];
    }, []).filter(({ share }) => share > 0);
}

type ScoreMeterProps = Omit<ComponentProps<typeof Meter>, 'children' | 'min'> &
    VariantProps<typeof scoreMeterVariants> & {
        /** Visual breakdown of the bar, in order (passed, then failed…); a single `tone` part worth `value` by default. */
        parts?: ScorePart[];
        /** Color of the bar when there are no `parts`. */
        tone?: Tone;
        /** Visible name of the meter; without it, give an `aria-label`. */
        label?: ReactNode;
        /** Visible value, such as “7 / 10 pass”; screen readers read `aria-valuetext` instead. */
        valueLabel?: ReactNode;
    };

/** A score or a share read at a glance, such as passed and failed examples of an evaluation. `size="sm"` fits a table cell. */
export function ScoreMeter({ value, max = 100, parts, tone = 'ok', label, valueLabel, size, className, ...props }: ScoreMeterProps) {
    return (
        <Meter data-slot="score-meter" value={value} max={max} className={cn(scoreMeterVariants({ size }), className)} {...props}>
            {label ? <MeterLabel>{label}</MeterLabel> : null}
            {valueLabel ? <MeterValue>{() => valueLabel}</MeterValue> : null}
            <MeterTrack className={trackVariants({ size })}>
                {toShares(parts ?? [{ value, tone }], max).map(({ tone, share }, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a part has no identity of its own, only its position in the bar.
                    <div key={index} data-slot="score-meter-part" data-tone={tone} className={cn('h-full transition-[width] duration-300', FILL[tone])} style={{ width: `${share}%` }} />
                ))}
            </MeterTrack>
        </Meter>
    );
}
