import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { useId } from 'react';
import { SectionHeading } from './SectionHeading.tsx';

type SurfaceProps = Omit<ComponentProps<'section'>, 'title'> & {
    accent?: boolean;
    /** Section title, rendered as an `h2` that labels the section. */
    title?: ReactNode;
    lead?: ReactNode;
};

/** Card-backed section; `accent` highlights it as the main step of the screen. */
export function Surface({ accent, title, lead, className, children, ...props }: SurfaceProps) {
    const headingId = useId();
    const titled = title != null;
    return (
        <section
            data-slot="surface"
            className={cn(
                'flex flex-col gap-4 rounded-xl bg-card p-5 text-card-foreground ring-1 ring-foreground/10',
                accent && 'ring-2 ring-primary',
                className
            )}
            aria-labelledby={titled ? headingId : undefined}
            {...props}
        >
            {titled ? <SectionHeading id={headingId} title={title} lead={lead} /> : null}
            {children}
        </section>
    );
}
