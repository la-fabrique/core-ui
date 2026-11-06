import type { ReactNode } from 'react';

/** Titre d'écran et phrase qui explique à quoi il sert. */
export function PageHeading({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
                <h1>{title}</h1>
                {lead && (
                    <p className="text-sm text-muted-foreground" data-testid="page-lead">
                        {lead}
                    </p>
                )}
            </div>
            {children}
        </div>
    );
}
