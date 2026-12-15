'use client';

import { Toast as ToastPrimitive } from '@base-ui/react/toast';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import type * as React from 'react';
import { Button } from './button';

const useToastManager = ToastPrimitive.useToastManager;

function ToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
    return <ToastPrimitive.Provider {...props} />;
}

function ToastViewport({ className, ...props }: ToastPrimitive.Viewport.Props) {
    return (
        <ToastPrimitive.Portal>
            <ToastPrimitive.Viewport
                data-slot="toast-viewport"
                className={cn(
                    // Newest toast nearest the corner; above dialogs (z-50) so a toast raised from one stays visible.
                    'fixed right-4 bottom-4 z-100 flex w-[calc(100%-2rem)] flex-col-reverse gap-2 outline-none sm:w-sm',
                    className
                )}
                {...props}
            />
        </ToastPrimitive.Portal>
    );
}

function Toast({ className, ...props }: ToastPrimitive.Root.Props) {
    return (
        <ToastPrimitive.Root
            data-slot="toast"
            className={cn(
                'group/toast relative grid grid-cols-[1fr_auto] items-start gap-x-2 gap-y-2 rounded-xl bg-popover p-3 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none select-none has-[>svg]:grid-cols-[auto_1fr_auto] focus-visible:ring-3 focus-visible:ring-ring/50 *:[svg]:mt-0.5 *:[svg:not([class*="size-"])]:size-4',
                '[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--toast-swipe-movement-y))] transition-[transform,opacity] duration-200 ease-out',
                'data-limited:hidden data-starting-style:[transform:translateY(100%)] data-starting-style:opacity-0 data-ending-style:opacity-0',
                'data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+100%))] data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+100%))]',
                className
            )}
            {...props}
        />
    );
}

function ToastText({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="toast-text" className={cn('grid min-w-0 gap-0.5', className)} {...props} />;
}

function ToastTitle({ className, ...props }: ToastPrimitive.Title.Props) {
    return <ToastPrimitive.Title data-slot="toast-title" className={cn('font-medium', className)} {...props} />;
}

function ToastDescription({ className, ...props }: ToastPrimitive.Description.Props) {
    return <ToastPrimitive.Description data-slot="toast-description" className={cn('text-muted-foreground', className)} {...props} />;
}

function ToastAction({ className, ...props }: ToastPrimitive.Action.Props) {
    return (
        <ToastPrimitive.Action
            data-slot="toast-action"
            className={cn('col-start-1 justify-self-start group-has-[>svg]/toast:col-start-2', className)}
            render={<Button variant="outline" size="sm" />}
            {...props}
        />
    );
}

function ToastClose({
    className,
    label,
    ...props
}: Omit<ToastPrimitive.Close.Props, 'children'> & {
    /** Close button label in the app's language, read by screen readers. */
    label: string;
}) {
    return (
        <ToastPrimitive.Close
            data-slot="toast-close"
            className={cn('col-start-2 row-start-1 -mt-1 -mr-1 group-has-[>svg]/toast:col-start-3', className)}
            render={<Button variant="ghost" size="icon-sm" />}
            {...props}
        >
            <XIcon />
            <span className="sr-only">{label}</span>
        </ToastPrimitive.Close>
    );
}

export { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastText, ToastTitle, ToastViewport, useToastManager };
