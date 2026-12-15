import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';

type SectionHeadingProps = Omit<ComponentProps<'div'>, 'title' | 'id'> & {
    title: ReactNode;
    lead?: ReactNode;
    /** Heading element, `h2` by default; the look stays the same at every level. */
    level?: 'h2' | 'h3' | 'h4';
    /** Set on the heading, so the section can point at it with `aria-labelledby`. */
    id?: string;
};

/** Section title with an optional lead sentence and actions, the section-level twin of `PageHeading`. */
export function SectionHeading({ title, lead, level: Heading = 'h2', id, className, children, ...props }: SectionHeadingProps) {
    return (
        <div data-slot="section-heading" className={cn('flex flex-wrap items-start justify-between gap-3', className)} {...props}>
            <div className="flex min-w-0 flex-col gap-1">
                <Heading data-slot="section-heading-title" id={id} className="font-heading text-lg font-semibold">
                    {title}
                </Heading>
                {lead != null ? (
                    <p data-slot="section-heading-lead" className="text-sm text-muted-foreground">
                        {lead}
                    </p>
                ) : null}
            </div>
            {children}
        </div>
    );
}
