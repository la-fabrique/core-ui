import { TextLink } from 'core-ui/TextLink';
import type { ComponentProps } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/TextLink',
    parameters: { layout: 'padded' }
});

type TextLinkArgs = {
    children: string;
    kind: 'internal' | 'external';
    newTabLabel: string;
    arrow: boolean;
};

// Stands in for a router's link component, to show that `render` keeps the TextLink look.
function RouterLink({ to, ...props }: { to: string } & ComponentProps<'a'>) {
    return <a href={`#${to}`} {...props} />;
}

export const Link = meta.type<{ args: TextLinkArgs }>().story({
    name: 'TextLink',
    args: {
        children: 'Open evaluation',
        kind: 'internal',
        newTabLabel: '(opens in a new tab)',
        arrow: true
    },
    argTypes: {
        children: { control: 'text' },
        kind: { control: 'select', options: ['internal', 'external'], description: '`external`: new tab, trailing icon and hidden `newTabLabel`' },
        newTabLabel: { control: 'text', description: 'Read by screen readers after the text, when `external`', if: { arg: 'kind', eq: 'external' } },
        arrow: { control: 'boolean', description: 'Trailing arrow for a link that leads on, when not `external`', if: { arg: 'kind', eq: 'internal' } }
    },
    render: ({ children, kind, newTabLabel, arrow }) =>
        kind === 'external' ? (
            <TextLink href="https://example.com" external newTabLabel={newTabLabel}>
                {children}
            </TextLink>
        ) : (
            <TextLink href="#evaluation" arrow={arrow}>
                {children}
            </TextLink>
        )
});

export const InText = meta.story({
    name: 'In running text',
    render: () => (
        <div className="flex max-w-md flex-col gap-4 text-sm">
            <p>
                The agent <TextLink render={<RouterLink to="/agents/hr-support" />}>hr-support</TextLink> answers questions about leave, payroll and
                benefits, and hands over to a person when it is not sure.
            </p>
            <p>
                Its conversations are kept for thirty days.{' '}
                <TextLink href="https://example.com/chat" external newTabLabel="(opens in a new tab)">
                    Open in chat
                </TextLink>
            </p>
            <p>
                A long link wraps with the text around it:{' '}
                <TextLink href="#evaluation" arrow>
                    open the latest evaluation of every example in the hr-support dataset
                </TextLink>
            </p>
        </div>
    )
});
