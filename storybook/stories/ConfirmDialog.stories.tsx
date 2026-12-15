import { ConfirmDialog } from 'core-ui/ConfirmDialog';
import { Button } from 'core-ui/primitives/button';
import { useState } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/ConfirmDialog'
});

type ConfirmArgs = {
    title: string;
    description: string;
    confirmLabel: string;
    cancelLabel: string;
    tone: 'default' | 'destructive';
    pending: boolean;
};

function ConfirmDemo(args: ConfirmArgs) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>
                Open
            </Button>
            <ConfirmDialog {...args} open={open} onConfirm={() => setOpen(false)} onCancel={() => setOpen(false)} />
        </>
    );
}

export const Props = meta.type<{ args: ConfirmArgs }>().story({
    args: {
        title: 'Delete hr-support?',
        description: 'Its files, its evaluation and its chat entry go. This cannot be undone.',
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
        tone: 'destructive',
        pending: false
    },
    argTypes: {
        title: { control: 'text' },
        description: { control: 'text' },
        confirmLabel: { control: 'text' },
        cancelLabel: { control: 'text' },
        tone: { control: 'select', options: ['default', 'destructive'] },
        pending: { control: 'boolean' }
    },
    render: (args) => <ConfirmDemo {...args} />
});

function PendingDemo() {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);

    async function handleConfirm() {
        setPending(true);
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setPending(false);
        setOpen(false);
    }

    return (
        <>
            <Button variant="destructive" onClick={() => setOpen(true)}>
                Delete the conversation
            </Button>
            <ConfirmDialog
                open={open}
                tone="destructive"
                title="Delete this conversation?"
                description="Its messages are removed for everyone."
                confirmLabel="Delete"
                cancelLabel="Cancel"
                pending={pending}
                onConfirm={handleConfirm}
                onCancel={() => setOpen(false)}
            />
        </>
    );
}

export const Pending = meta.story({
    name: 'Pending while the action runs',
    render: () => <PendingDemo />
});
