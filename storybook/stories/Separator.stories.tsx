import { Separator } from 'core-ui/primitives/separator';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Separator'
});

export const Default = meta.type<{ args: { orientation: 'horizontal' | 'vertical' } }>().story({
    args: { orientation: 'horizontal' },
    argTypes: { orientation: { control: 'select', options: ['horizontal', 'vertical'] } },
    render: ({ orientation }) => (
        <div className={orientation === 'vertical' ? 'flex h-5 items-center gap-3 text-sm' : 'grid w-60 gap-3 text-sm'}>
            <span>Overview</span>
            <Separator orientation={orientation} />
            <span>Activity</span>
        </div>
    )
});
