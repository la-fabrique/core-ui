import { Skeleton } from 'core-ui/primitives/skeleton';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Skeleton'
});

const SHAPES = { line: 'h-4 w-60', circle: 'size-10 rounded-full', block: 'h-32 w-60 rounded-xl' };

export const Default = meta.type<{ args: { shape: keyof typeof SHAPES } }>().story({
    args: { shape: 'line' },
    argTypes: { shape: { control: 'select', options: Object.keys(SHAPES), description: 'Set through `className`: a skeleton has no size of its own' } },
    render: ({ shape }) => <Skeleton className={SHAPES[shape]} />
});

export const Person = meta.story({
    render: () => (
        <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="grid gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-24" />
            </div>
        </div>
    )
});
