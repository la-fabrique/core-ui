import { CATEGORY_COUNT, categoryClasses } from 'core-ui/category';
import { Avatar, AvatarFallback } from 'core-ui/primitives/avatar';
import { Badge } from 'core-ui/primitives/badge';
import { cn } from 'cn';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Theme/Categorical palette',
    parameters: { layout: 'padded' }
});

const NAMES = ['Planner', 'Researcher', 'Writer', 'Reviewer', 'Translator', 'Archivist', 'Summarizer', 'Critic'];

function entitiesOf(count: number) {
    return Array.from({ length: Math.max(count, 0) }, (_, index) => {
        const name = NAMES[index % NAMES.length] ?? '';
        return { id: index, name: index < NAMES.length ? name : `${name} ${Math.floor(index / NAMES.length) + 1}` };
    });
}

type EntitiesArgs = { count: number; size: 'sm' | 'default' | 'lg'; surface: 'page' | 'card' };

export const Entities = meta.type<{ args: EntitiesArgs }>().story({
    args: { count: CATEGORY_COUNT, size: 'default', surface: 'page' },
    argTypes: {
        count: { control: { type: 'number', min: 1, max: 12 }, description: `Colours repeat past ${CATEGORY_COUNT} entities` },
        size: { control: 'select', options: ['sm', 'default', 'lg'] },
        surface: { control: 'select', options: ['page', 'card'], description: 'What the names sit on' }
    },
    render: ({ count, size, surface }) => (
        <ul className={cn('flex max-w-sm flex-col gap-3 rounded-lg p-4', surface === 'card' && 'border bg-card')}>
            {entitiesOf(count).map(({ id, name }) => {
                const category = categoryClasses(id);
                return (
                    <li key={id} className="flex items-center gap-3">
                        <Avatar size={size}>
                            <AvatarFallback className={cn('font-medium', category.surface)}>{name.slice(0, 2)}</AvatarFallback>
                        </Avatar>
                        <span className={cn('text-sm font-medium', category.text)}>{name}</span>
                        <Badge className={cn('ml-auto', category.surface)}>{name}</Badge>
                    </li>
                );
            })}
        </ul>
    )
});

export const NextToStatuses = meta.story({
    render: () => (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
                {entitiesOf(CATEGORY_COUNT).map(({ id, name }) => (
                    <Badge key={id} className={categoryClasses(id).surface}>
                        {name}
                    </Badge>
                ))}
            </div>
            <div className="flex flex-wrap gap-2">
                <Badge variant="success">Success</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="destructive">Destructive</Badge>
                <Badge variant="secondary">Secondary</Badge>
            </div>
        </div>
    )
});
