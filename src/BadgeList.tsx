import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Badge, badgeVariants } from './primitives/badge.tsx';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from './primitives/popover.tsx';

/** The badge variants that read as a list item; `ghost` and `link` look like actions. */
export type BadgeListVariant = 'secondary' | 'outline' | 'default' | 'success' | 'warning' | 'destructive';

type BadgeListProps = {
    /** Labels to show, distinct: each one is its own key. */
    items: readonly string[];
    /** Name of the list, e.g. "Groups": title of the popover and accessible name of the inline list. */
    label: string;
    /** Accessible name of the `+N` button; include the count so it matches what is shown, e.g. `n => \`${n} more groups\``. */
    moreLabel: (count: number) => string;
    /** Badges shown before the `+N` button. */
    max?: number;
    /** Shown when `items` is empty, e.g. "Everyone". */
    empty?: ReactNode;
    variant?: BadgeListVariant;
} & ComponentProps<'div'>;

/** Short labels on a single line, the rest behind a `+N` popover: keeps a table row compact however many items there are. */
export function BadgeList({ items, label, moreLabel, max = 3, empty, variant = 'secondary', className, ...props }: BadgeListProps) {
    const shown = items.slice(0, Math.max(0, max));
    const hidden = items.length - shown.length;
    // The button must not look like one more item.
    const moreVariant = variant === 'outline' ? 'secondary' : 'outline';
    return (
        <div data-slot="badge-list" className={cn('flex max-w-full min-w-0 items-center gap-1', className)} {...props}>
            {items.length === 0 ? (
                <span data-slot="badge-list-empty" className="text-muted-foreground">
                    {empty}
                </span>
            ) : (
                <>
                    {shown.length > 0 && (
                        <ul aria-label={label} className="flex min-w-0 items-center gap-1">
                            {shown.map(item => (
                                <BadgeListItem key={item} item={item} variant={variant} />
                            ))}
                        </ul>
                    )}
                    {hidden > 0 && (
                        <Popover>
                            <PopoverTrigger
                                data-slot="badge-list-more"
                                aria-label={moreLabel(hidden)}
                                className={cn(badgeVariants({ variant: moreVariant }), 'cursor-pointer outline-none hover:bg-muted data-popup-open:bg-muted')}
                            >
                                +{hidden}
                            </PopoverTrigger>
                            <PopoverContent data-slot="badge-list-panel" align="start" className="w-auto max-w-xs gap-2 p-2">
                                <PopoverHeader className="flex-row items-baseline justify-between gap-3 px-1">
                                    <PopoverTitle className="text-xs">{label}</PopoverTitle>
                                    <span className="text-xs text-muted-foreground tabular-nums">{items.length}</span>
                                </PopoverHeader>
                                {/* The page background, not the popover's: in the dark theme --popover and --secondary are the same color, and the badges would melt into the panel. */}
                                <ul className="flex max-h-60 flex-wrap content-start gap-1.5 overflow-y-auto rounded-md border border-border bg-background p-2">
                                    {items.map(item => (
                                        <BadgeListItem key={item} item={item} variant={variant} className="max-w-full" />
                                    ))}
                                </ul>
                            </PopoverContent>
                        </Popover>
                    )}
                </>
            )}
        </div>
    );
}

function BadgeListItem({ item, variant, className }: { item: string; variant: BadgeListVariant; className?: string }) {
    // A long label is capped and shrinks with an ellipsis rather than widening the cell, so it cannot crush the short ones; the full text stays in the popover and the title.
    return (
        <Badge render={<li />} variant={variant} title={item} className={cn('max-w-40 min-w-0 shrink justify-start', className)}>
            <span className="truncate">{item}</span>
        </Badge>
    );
}
