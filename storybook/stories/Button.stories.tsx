import { Button } from 'core-ui/primitives/button';
import { PlusIcon } from 'lucide-react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Button',
    component: Button,
    args: { children: 'Save' },
    argTypes: {
        variant: { control: 'select', options: ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] },
        size: { control: 'select', options: ['xs', 'sm', 'default', 'lg'] }
    }
});

export const Default = meta.story({});

export const Variants = meta.story({
    render: () => (
        <div className="flex flex-wrap gap-2">
            <Button>Default</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="link">Link</Button>
        </div>
    )
});

export const WithIcon = meta.story({
    render: () => (
        <div className="flex gap-2">
            <Button>
                <PlusIcon data-icon="inline-start" />
                Add
            </Button>
            <Button size="icon" variant="outline" aria-label="Add">
                <PlusIcon />
            </Button>
        </div>
    )
});
