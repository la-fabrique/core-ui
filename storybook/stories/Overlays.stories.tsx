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

export const TabsStory = meta.story({
    name: 'Tabs',
    render: () => (
        <Tabs defaultValue="overview" className="w-80">
            <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">Overview content.</TabsContent>
            <TabsContent value="activity">Activity content.</TabsContent>
        </Tabs>
    )
});
