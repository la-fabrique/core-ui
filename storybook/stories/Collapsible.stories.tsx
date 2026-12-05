import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from 'core-ui/primitives/collapsible';
import { ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Collapsible',
    component: Collapsible
});

function ActionLine({ pending = false }: { pending?: boolean }) {
    return (
        <Collapsible className="w-80 text-sm">
            <CollapsibleTrigger className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground [&_svg]:size-4 [&_svg]:transition-transform [&[data-panel-open]_svg]:rotate-90">
                <ChevronRightIcon />
                <span className={pending ? 'shimmer' : undefined}>Read leave balance</span>
            </CollapsibleTrigger>
            <CollapsiblePanel className="mt-1 ml-2 grid gap-1 border-l border-border pl-3 font-mono text-xs">
                <p>Input {'{"employee": "marie"}'}</p>
                <p>Result {'{"days_left": 12}'}</p>
            </CollapsiblePanel>
        </Collapsible>
    );
}

export const Default = meta.story({
    render: () => <ActionLine />
});

export const Pending = meta.story({
    render: () => <ActionLine pending />
});

function ControlledDemo() {
    const [open, setOpen] = useState(true);
    return (
        <div className="grid gap-2 text-sm">
            <p className="text-muted-foreground">Open: {open ? 'yes' : 'no'}</p>
            <Collapsible open={open} onOpenChange={setOpen}>
                <CollapsibleTrigger className="underline underline-offset-4">Toggle</CollapsibleTrigger>
                <CollapsiblePanel className="mt-1">Panel kept open by the caller.</CollapsiblePanel>
            </Collapsible>
        </div>
    );
}

export const Controlled = meta.story({
    render: () => <ControlledDemo />
});
