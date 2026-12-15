import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cn } from 'cn';
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type TextLinkProps = (
    | {
          /** Opens in a new tab, with a trailing icon. */
          external: true;
          /** Hidden text read by screen readers after the link text ("opens in a new tab"). */
          newTabLabel: ReactNode;
          arrow?: never;
      }
    | {
          external?: false;
          newTabLabel?: never;
          /** Trailing arrow, for a link that leads on to another screen. */
          arrow?: boolean;
      }
) &
    useRender.ComponentProps<'a'>;

/** A link in running text, internal or external, with the theme's single link look. */
export function TextLink({ external, newTabLabel, arrow, className, children, render, ...props }: TextLinkProps) {
    return useRender({
        defaultTagName: 'a',
        render,
        props: mergeProps<'a'>(
            {
                // Inline, not inline-flex: a long link has to wrap with the text around it.
                className: cn(
                    'group/text-link rounded-xs font-medium text-primary-text underline decoration-primary-text/40 underline-offset-4 transition-colors outline-none hover:decoration-current focus-visible:ring-3 focus-visible:ring-ring/50',
                    '[&_svg]:ms-0.5 [&_svg]:inline [&_svg]:size-[1em] [&_svg]:align-[-0.125em]',
                    className
                ),
                ...(external && { target: '_blank', rel: 'noreferrer' }),
                children: (
                    <>
                        {children}
                        {external ? (
                            <>
                                <ArrowUpRightIcon aria-hidden />
                                {/* Without the space the accessible name runs both texts together. */}
                                {' '}
                                <span className="sr-only">{newTabLabel}</span>
                            </>
                        ) : (
                            arrow && <ArrowRightIcon aria-hidden className="transition-transform motion-safe:group-hover/text-link:translate-x-0.5" />
                        )}
                    </>
                )
            },
            props
        ),
        state: { slot: 'text-link' }
    });
}
