import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** Card-backed section; `accent` highlights it as the main step of the screen. */
export function Surface({ accent, className, ...props }: { accent?: boolean } & ComponentProps<'section'>) {
    return (
        <section
            className={cn(
                'flex flex-col gap-4 rounded-xl bg-card p-5 text-card-foreground ring-1 ring-foreground/10',
                accent && 'ring-2 ring-primary',
                className
            )}
            {...props}
        />
    );
}
