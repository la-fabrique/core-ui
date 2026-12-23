import { Button } from 'core-ui/primitives/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from 'core-ui/primitives/card';
import { EllipsisVerticalIcon } from 'lucide-react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Card'
});

const ACTIONS = {
    none: null,
    button: (
        <Button variant="outline" size="sm">
            Edit
        </Button>
    ),
    icon: (
        <Button variant="ghost" size="icon" aria-label="More actions">
            <EllipsisVerticalIcon />
        </Button>
    )
};

type CardArgs = {
    size: 'default' | 'sm';
    title: string;
    description: string;
    content: string;
    action: keyof typeof ACTIONS;
    footer: string;
};

export const Default = meta.type<{ args: CardArgs }>().story({
    args: {
        size: 'default',
        title: 'hr-support',
        description: 'Answers questions about leave and payroll.',
        content: 'Last run two minutes ago.',
        action: 'button',
        footer: 'Updated by Ada Lovelace'
    },
    argTypes: {
        size: { control: 'select', options: ['default', 'sm'] },
        title: { control: 'text' },
        description: { control: 'text' },
        content: { control: 'text' },
        action: { control: 'select', options: Object.keys(ACTIONS) },
        footer: { control: 'text', description: 'Empty: no footer' }
    },
    render: ({ size, title, description, content, action, footer }) => (
        <Card size={size} className="w-80">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                {description && <CardDescription>{description}</CardDescription>}
                {ACTIONS[action] && <CardAction>{ACTIONS[action]}</CardAction>}
            </CardHeader>
            <CardContent>{content}</CardContent>
            {footer && <CardFooter>{footer}</CardFooter>}
        </Card>
    )
});
