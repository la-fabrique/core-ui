// Retours à l'utilisateur, identiques dans toutes les interfaces : erreur, information, chargement.
import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Alert } from './primitives/alert.tsx';

/** Erreur annoncée aux lecteurs d'écran. */
export function ErrorAlert({ className, ...props }: ComponentProps<'div'>) {
    return <Alert variant="destructive" className={cn('[&_ul]:list-disc [&_ul]:pl-4', className)} {...props} />;
}

/** Information sans urgence : seule l'erreur porte le rôle alert. */
export function Notice({ tone = 'default', ...props }: { tone?: 'default' | 'success' | 'warning' | 'info' } & ComponentProps<'div'>) {
    return <Alert variant={tone} role="note" {...props} />;
}

export function Loading({ children }: { children: ReactNode }) {
    return <p className="px-6 py-10 text-center text-sm text-muted-foreground">{children}</p>;
}
