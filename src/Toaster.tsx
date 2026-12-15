import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    Toast,
    ToastAction,
    ToastClose,
    ToastDescription,
    ToastProvider,
    ToastText,
    ToastTitle,
    ToastViewport,
    useToastManager
} from './primitives/toast.tsx';

export type ToastTone = 'success' | 'error' | 'info';

export type ToastOptions = {
    tone?: ToastTone;
    title: ReactNode;
    description?: ReactNode;
    /** A button that runs `onClick` then closes the toast, such as "Undo". */
    action?: { label: ReactNode; onClick: () => void };
    /** Milliseconds before it leaves; `0` keeps it until closed. Errors stay by default. */
    timeout?: number;
};

const TONE_ICONS: Record<ToastTone, ReactNode> = {
    success: <CircleCheckIcon className="text-success" />,
    error: <CircleAlertIcon className="text-destructive" />,
    info: <InfoIcon className="text-muted-foreground" />
};

function isTone(type: string | undefined): type is ToastTone {
    return type === 'success' || type === 'error' || type === 'info';
}

function ToastList({ closeLabel }: { closeLabel: string }) {
    const { toasts } = useToastManager();
    return toasts.map(toast => (
        <Toast key={toast.id} toast={toast}>
            {isTone(toast.type) ? TONE_ICONS[toast.type] : null}
            <ToastText>
                <ToastTitle />
                <ToastDescription />
            </ToastText>
            <ToastClose label={closeLabel} />
            {toast.actionProps ? <ToastAction /> : null}
        </Toast>
    ));
}

/** Shows the toasts raised by `useToast()` in the bottom corner; placed once, around the app. */
export function Toaster({
    label,
    closeLabel,
    timeout,
    limit,
    className,
    children
}: {
    /** Names the notification region for screen readers, in the app's language. */
    label: string;
    /** Label of each toast's close button, in the app's language. */
    closeLabel: string;
    /** Milliseconds before a toast other than an error leaves; 5000 by default. */
    timeout?: number;
    /** Toasts shown at once, 3 by default; older ones are hidden until a newer one leaves. */
    limit?: number;
    className?: string;
    children: ReactNode;
}) {
    return (
        <ToastProvider timeout={timeout} limit={limit}>
            {children}
            <ToastViewport aria-label={label} className={className}>
                <ToastList closeLabel={closeLabel} />
            </ToastViewport>
        </ToastProvider>
    );
}

/** Raises a toast to confirm or refuse an action out of the page flow; needs a `Toaster` above. */
export function useToast() {
    const manager = useToastManager();

    function toast({ tone = 'info', title, description, action, timeout }: ToastOptions) {
        const isError = tone === 'error';
        const id = manager.add({
            type: tone,
            title,
            description,
            // Errors are announced assertively and wait for the person to read them.
            priority: isError ? 'high' : 'low',
            timeout: timeout ?? (isError ? 0 : undefined),
            actionProps: action && {
                children: action.label,
                onClick: () => {
                    action.onClick();
                    manager.close(id);
                }
            }
        });
        return id;
    }

    return { toast, close: manager.close };
}
