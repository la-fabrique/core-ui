import { BadgeList, type BadgeListVariant } from 'core-ui/BadgeList';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from 'core-ui/primitives/table';
import preview from '../.storybook/preview.tsx';

const GROUPS = ['human-resources', 'finance', 'legal', 'customer-success-and-support-europe', 'marketing', 'sales', 'engineering', 'design', 'data', 'security'];

const AGENTS = [
    { name: 'hr-support', groups: GROUPS },
    { name: 'audit-docs', groups: [] },
    { name: 'legal-review', groups: ['legal'] },
    { name: 'onboarding', groups: GROUPS.slice(2, 6) }
];

const VARIANTS: BadgeListVariant[] = ['secondary', 'outline', 'default', 'success', 'warning', 'destructive'];

const moreGroups = (count: number) => `${count} more groups`;

const meta = preview.meta({
    title: 'Components/BadgeList',
    component: BadgeList,
    parameters: { layout: 'padded' }
});

export const InATable = meta.story({
    render: () => (
        <div className="w-full max-w-xl">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Agent</TableHead>
                        <TableHead className="w-64">Groups</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {AGENTS.map(agent => (
                        <TableRow key={agent.name}>
                            <TableCell>{agent.name}</TableCell>
                            <TableCell className="max-w-64">
                                <BadgeList items={agent.groups} label="Groups" moreLabel={moreGroups} max={2} empty="Everyone" />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
});

export const Counts = meta.story({
    render: () => (
        <div className="flex flex-col gap-3">
            {[0, 1, 3, 5, 10].map(count => (
                <BadgeList key={count} items={GROUPS.slice(0, count)} label="Groups" moreLabel={moreGroups} empty="Everyone" />
            ))}
        </div>
    )
});

export const Variants = meta.story({
    render: () => (
        <div className="w-full max-w-xl">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Variant</TableHead>
                        <TableHead className="w-80">Groups</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {VARIANTS.map(variant => (
                        <TableRow key={variant}>
                            <TableCell>{variant}</TableCell>
                            <TableCell>
                                <BadgeList items={GROUPS} label="Groups" moreLabel={moreGroups} variant={variant} />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
});

export const CustomItems = meta.story({
    render: () => (
        <div className="max-w-sm">
            <BadgeList
                items={AGENTS}
                itemKey={agent => agent.name}
                itemLabel={agent => agent.name}
                renderItem={agent => (
                    <>
                        <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full bg-primary/15 text-[9px] text-primary">
                            {agent.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="truncate">{agent.name}</span>
                    </>
                )}
                itemProps={agent => ({ 'data-agent-name': agent.name })}
                label="Agents"
                moreLabel={count => `${count} more agents`}
                max={2}
            />
        </div>
    )
});
