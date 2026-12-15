import { Toaster, type ToastTone, useToast } from 'core-ui/Toaster';
import { Button } from 'core-ui/primitives/button';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/Toaster'
});

const ACTIONS = {
    none: undefined,
    undo: { label: 'Undo', onClick: () => {} },
    retry: { label: 'Retry', onClick: () => {} }
};

type ToastArgs = {
    tone: ToastTone;
    title: string;
    description: string;
    action: keyof typeof ACTIONS;
    timeout?: number;
    label: string;
    closeLabel: string;
};

function RaiseButton({ tone, title, description, action, timeout }: Omit<ToastArgs, 'label' | 'closeLabel'>) {
    const { toast } = useToast();
    return (
        <Button variant="outline" onClick={() => toast({ tone, title, description: description || undefined, action: ACTIONS[action], timeout })}>
            Raise a toast
        </Button>
    );
}

export const Props = meta.type<{ args: ToastArgs }>().story({
    args: {
        tone: 'success',
        title: 'hr-support is ready.',
        description: 'It now shows in the chat.',
        action: 'none',
        label: 'Notifications',
        closeLabel: 'Close'
    },
    argTypes: {
        tone: { control: 'select', options: ['success', 'error', 'info'] },
        title: { control: 'text' },
        description: { control: 'text' },
        action: { control: 'select', options: Object.keys(ACTIONS) },
        timeout: { control: 'number', description: '0 keeps the toast until closed; errors stay unless set' },
        label: { control: 'text' },
        closeLabel: { control: 'text' }
    },
    render: ({ label, closeLabel, ...args }) => (
        <Toaster label={label} closeLabel={closeLabel}>
            <RaiseButton {...args} />
        </Toaster>
    )
});

function ActionsDemo() {
    const { toast } = useToast();
    return (
        <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => toast({ tone: 'success', title: 'hr-support is ready.' })}>
                Declare ready
            </Button>
            <Button
                variant="outline"
                onClick={() =>
                    toast({
                        tone: 'info',
                        title: 'Tool request moved to Review.',
                        action: { label: 'Undo', onClick: () => toast({ tone: 'info', title: 'Move undone.' }) }
                    })
                }
            >
                Move a tool request
            </Button>
            <Button
                variant="destructive"
                onClick={() =>
                    toast({
                        tone: 'error',
                        title: 'hr-support could not be deleted.',
                        description: 'It is still used by two conversations.'
                    })
                }
            >
                Delete
            </Button>
        </div>
    );
}

export const Actions = meta.story({
    name: 'Success, undo and a refusal that stays',
    render: () => (
        <Toaster label="Notifications" closeLabel="Close">
            <ActionsDemo />
        </Toaster>
    )
});

function StackDemo() {
    const { toast } = useToast();
    function handleClick() {
        for (const name of ['billing', 'hr-support', 'it-desk', 'legal']) {
            toast({ tone: 'success', title: `${name} is ready.`, timeout: 10000 });
        }
    }
    return (
        <Button variant="outline" onClick={handleClick}>
            Declare four agents ready
        </Button>
    );
}

export const Stack = meta.story({
    name: 'More toasts than the limit',
    render: () => (
        <Toaster label="Notifications" closeLabel="Close">
            <StackDemo />
        </Toaster>
    )
});
