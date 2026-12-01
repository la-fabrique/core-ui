import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Alert } from './primitives/alert.tsx';

/** Error announced to screen readers. */
export function ErrorAlert({ className, ...props }: ComponentProps<'div'>) {
    return <Alert variant="destructive" className={cn('[&_ul]:list-disc [&_ul]:pl-4', className)} {...props} />;
}

/** Non-urgent message: only errors get role="alert". */
export function Notice({ tone = 'default', ...props }: { tone?: 'default' | 'success' | 'warning' | 'info' } & ComponentProps<'div'>) {
    return <Alert variant={tone} role="note" {...props} />;
}

export function Loading({ children }: { children: ReactNode }) {
    return <p className="px-6 py-10 text-center text-sm text-muted-foreground">{children}</p>;
}
