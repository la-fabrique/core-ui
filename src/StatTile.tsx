import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Skeleton } from './primitives/skeleton.tsx';

type StatTileProps = {
    label: ReactNode;
    value: ReactNode;
    detail?: ReactNode;
    icon?: ReactNode;
    /** While the value loads, the text read by screen readers ("Loading…"): the tile keeps its size, with skeletons in place of value and detail. */
    loading?: ReactNode;
} & Omit<useRender.ComponentProps<'div'>, 'children'>;

/** Dashboard metric. With `render={<a href="…" />}` the whole tile links to the detail screen. */
export function StatTile({ label, value, detail, icon, loading, className, render, ...props }: StatTileProps) {
    const busy = Boolean(loading);
    return useRender({
        defaultTagName: 'div',
        render,
        props: mergeProps<'div'>(
            {
                'aria-busy': busy || undefined,
                className: cn(
                    'flex flex-col gap-1 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10',
                    render && 'transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    className
                ),
                children: (
                    <>
                        <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground [&_svg]:size-4">
                            <span data-slot="stat-tile-label">{label}</span>
                            {icon}
                        </span>
                        {busy ? (
                            <>
                                <span className="sr-only">{loading}</span>
                                {/* Each skeleton plus its margins fills the line box of the text it stands for, so the tile does not move when data arrives. */}
                                <Skeleton aria-hidden data-slot="stat-tile-value" className="my-1 h-7 w-20" />
                                <Skeleton aria-hidden className="my-0.5 h-3 w-28" />
                            </>
                        ) : (
                            <>
                                <span className="font-heading text-3xl font-semibold tabular-nums" data-slot="stat-tile-value">
                                    {value}
                                </span>
                                {detail != null && detail !== false && <span className="text-xs text-muted-foreground">{detail}</span>}
                            </>
                        )}
                    </>
                )
            },
            props
        ),
        state: { slot: 'stat-tile' }
    });
}
