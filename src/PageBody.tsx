import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** Root of a screen: stacks its heading and sections with the shell's vertical spacing. */
export function PageBody({ className, ...props }: ComponentProps<'div'>) {
    return <div data-slot="page-body" className={cn('flex min-h-0 flex-1 flex-col gap-4', className)} {...props} />;
}
