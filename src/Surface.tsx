import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** Section sur fond de carte ; accent la met en avant comme étape principale de l'écran. */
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
