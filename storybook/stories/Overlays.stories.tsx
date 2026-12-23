import { Button } from 'core-ui/primitives/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from 'core-ui/primitives/dialog';
import { Input } from 'core-ui/primitives/input';
import { Label } from 'core-ui/primitives/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from 'core-ui/primitives/tabs';
import { useId } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Interactive'
});

function DialogDemo() {
    const nameId = useId();
    return (
        <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>Rename</DialogTrigger>
            <DialogContent closeLabel="Close">
                <DialogHeader>
                    <DialogTitle>Rename the project</DialogTitle>
                    <DialogDescription>The new name is visible to every member.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-2">
                    <Label htmlFor={nameId}>Name</Label>
                    <Input id={nameId} defaultValue="core-ui" />
                </div>
                <DialogFooter>
                    <Button>Save</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export const DialogStory = meta.story({
    name: 'Dialog',
    render: () => <DialogDemo />
});

type TabsArgs = { orientation: 'horizontal' | 'vertical'; variant: 'default' | 'line'; disabled: boolean };

export const TabsStory = meta.type<{ args: TabsArgs }>().story({
    name: 'Tabs',
    args: { orientation: 'horizontal', variant: 'default', disabled: false },
    argTypes: {
        orientation: { control: 'select', options: ['horizontal', 'vertical'] },
        variant: { control: 'select', options: ['default', 'line'], description: 'Look of `TabsList`' },
        disabled: { control: 'boolean', description: 'Disables the second tab' }
    },
    render: ({ orientation, variant, disabled }) => (
        <Tabs defaultValue="overview" orientation={orientation} className="w-80">
            <TabsList variant={variant}>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity" disabled={disabled}>Activity</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">Overview content.</TabsContent>
            <TabsContent value="activity">Activity content.</TabsContent>
        </Tabs>
    )
});
