import { cva, type VariantProps } from 'class-variance-authority';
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

const emptyStateVariants = cva('group/empty-state flex flex-col items-center text-center text-balance', {
    variants: {
        size: {
            sm: 'gap-1.5 px-4 py-8',
            default: 'gap-2 px-6 py-16'
        }
    },
    defaultVariants: { size: 'default' }
});

type EmptyStateProps = Omit<ComponentProps<'div'>, 'title' | 'children'> &
    VariantProps<typeof emptyStateVariants> & {
        title: ReactNode;
        icon?: ReactNode;
        description?: ReactNode;
        /** What to do next, typically a `Button`. */
        action?: ReactNode;
    };

/** Explains why a list, table or page has nothing to show and what to do next; `size="sm"` inside a table or a card. */
export function EmptyState({ title, icon, description, action, size, className, ...props }: EmptyStateProps) {
    return (
        <div data-slot="empty-state" data-size={size ?? 'default'} className={cn(emptyStateVariants({ size }), className)} {...props}>
            {icon ? (
                <div data-slot="empty-state-icon" aria-hidden className="mb-2 flex size-14 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground group-data-[size=sm]/empty-state:size-10 [&_svg]:size-7 group-data-[size=sm]/empty-state:[&_svg]:size-5">
                    {icon}
                </div>
            ) : null}
            <div data-slot="empty-state-title" className="font-heading text-base font-medium text-foreground">
                {title}
            </div>
            {description ? (
                <div data-slot="empty-state-description" className="max-w-sm text-sm text-muted-foreground">
                    {description}
                </div>
            ) : null}
            {action ? (
                <div data-slot="empty-state-action" className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    {action}
                </div>
            ) : null}
        </div>
    );
}
