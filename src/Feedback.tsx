import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from './primitives/alert.tsx';

type Tone = 'default' | 'success' | 'warning' | 'info' | 'destructive';

const TONE_ICONS: Record<Tone, ReactNode> = {
    default: <InfoIcon />,
    success: <CircleCheckIcon />,
    warning: <TriangleAlertIcon />,
    info: <InfoIcon />,
    destructive: <CircleAlertIcon />
};

type FeedbackAlertProps = Omit<ComponentProps<'div'>, 'title'> & {
    title?: ReactNode;
    description?: ReactNode;
    /** Replaces the tone's icon; `null` for none. */
    icon?: ReactNode;
    /** A way out placed at the end, typically a retry `Button` or a link. */
    action?: ReactNode;
};

function FeedbackAlert({ tone, title, description, icon, action, children, ...props }: FeedbackAlertProps & { tone: Tone }) {
    // The default icon only comes with the props form: children written before it may carry their own icon.
    const shownIcon = icon === undefined ? (title || description ? TONE_ICONS[tone] : null) : icon;
    return (
        <Alert variant={tone} {...props}>
            {shownIcon}
            {title ? <AlertTitle>{title}</AlertTitle> : null}
            {description ? <AlertDescription>{description}</AlertDescription> : null}
            {children}
            {action ? (
                <div data-slot="alert-footer" className="mt-2 flex flex-wrap items-center justify-end gap-2 group-has-[>svg]/alert:col-start-2">
                    {action}
                </div>
            ) : null}
        </Alert>
    );
}

/** Error announced to screen readers, optionally with a way out (`action`). */
export function ErrorAlert({ className, ...props }: FeedbackAlertProps) {
    return <FeedbackAlert tone="destructive" className={cn('[&_ul]:list-disc [&_ul]:pl-4', className)} {...props} />;
}

/** Non-urgent message: only errors get role="alert". */
export function Notice({ tone = 'default', ...props }: { tone?: Exclude<Tone, 'destructive'> } & FeedbackAlertProps) {
    return <FeedbackAlert tone={tone} role="note" {...props} />;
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
