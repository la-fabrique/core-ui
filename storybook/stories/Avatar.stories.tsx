import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from 'core-ui/primitives/avatar';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Avatar'
});

// Inlined, so the story needs no network.
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="teal"/><circle cx="20" cy="15" r="7" fill="white"/><circle cx="20" cy="40" r="14" fill="white"/></svg>'
)}`;

type AvatarArgs = {
    size: 'sm' | 'default' | 'lg';
    initials: string;
    picture: boolean;
    badge: boolean;
};

export const Default = meta.type<{ args: AvatarArgs }>().story({
    args: {
        size: 'default',
        initials: 'AL',
        picture: false,
        badge: false
    },
    argTypes: {
        size: { control: 'select', options: ['sm', 'default', 'lg'] },
        initials: { control: 'text', description: 'Shown without a picture, or until it loads' },
        picture: { control: 'boolean' },
        badge: { control: 'boolean' }
    },
    render: ({ size, initials, picture, badge }) => (
        <Avatar size={size}>
            {picture && <AvatarImage src={PICTURE} alt="Ada Lovelace" />}
            <AvatarFallback>{initials}</AvatarFallback>
            {badge && <AvatarBadge />}
        </Avatar>
    )
});

export const Group = meta.story({
    render: () => (
        <AvatarGroup>
            <Avatar>
                <AvatarFallback>AL</AvatarFallback>
            </Avatar>
            <Avatar>
                <AvatarFallback>GH</AvatarFallback>
            </Avatar>
            <AvatarGroupCount>+3</AvatarGroupCount>
        </AvatarGroup>
    )
});
