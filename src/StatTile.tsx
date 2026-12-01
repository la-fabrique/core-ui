import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cn } from 'cn';
import type { ReactNode } from 'react';

type StatTileProps = { label: ReactNode; value: ReactNode; detail?: ReactNode; icon?: ReactNode } & Omit<useRender.ComponentProps<'div'>, 'children'>;

/** Indicateur d'un tableau de bord : libellé, valeur, détail facultatif. Avec `render={<a href="…" />}`, la tuile entière mène à l'écran détaillé. */
export function StatTile({ label, value, detail, icon, className, render, ...props }: StatTileProps) {
    return useRender({
        defaultTagName: 'div',
        render,
        props: mergeProps<'div'>(
            {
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
                        <span className="font-heading text-3xl font-semibold tabular-nums" data-slot="stat-tile-value">
                            {value}
                        </span>
                        {detail && <span className="text-xs text-muted-foreground">{detail}</span>}
                    </>
                )
            },
            props
        ),
        state: { slot: 'stat-tile' }
    });
}
