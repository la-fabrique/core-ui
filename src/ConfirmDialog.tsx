import type { ComponentProps, ReactNode } from 'react';
import { useRef } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from './primitives/alert-dialog.tsx';

type ConfirmDialogProps = Omit<ComponentProps<typeof AlertDialogContent>, 'title' | 'children' | 'initialFocus'> & {
    open: boolean;
    title: ReactNode;
    /** What the action removes or changes, and whether it can be undone. */
    description?: ReactNode;
    confirmLabel: ReactNode;
    cancelLabel: ReactNode;
    /** `destructive` for an action that deletes or cannot be undone. */
    tone?: 'default' | 'destructive';
    /** The action is running: both buttons are disabled and Escape is ignored. */
    pending?: boolean;
    onConfirm: () => void;
    /** Called by the cancel button and by Escape. */
    onCancel: () => void;
};

/** Asks the user to confirm an irreversible action before it runs. */
export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel,
    cancelLabel,
    tone = 'default',
    pending = false,
    onConfirm,
    onCancel,
    ...props
}: ConfirmDialogProps) {
    // Focus starts on the safe choice, so a stray Enter never confirms.
    const cancelRef = useRef<HTMLButtonElement>(null);

    function handleOpenChange(nextOpen: boolean) {
        if (!nextOpen && !pending) {
            onCancel();
        }
    }

    return (
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogContent data-slot="confirm-dialog" initialFocus={cancelRef} aria-busy={pending || undefined} {...props}>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel ref={cancelRef} disabled={pending}>
                        {cancelLabel}
                    </AlertDialogCancel>
                    <AlertDialogAction variant={tone} disabled={pending} onClick={onConfirm}>
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
