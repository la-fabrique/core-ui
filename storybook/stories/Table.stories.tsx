import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from 'core-ui/primitives/table';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Table',
    parameters: { layout: 'padded' }
});

const TEAMS = [
    { name: 'Design', members: 6 },
    { name: 'Platform', members: 11 },
    { name: 'Mobile', members: 4 }
];

type TableArgs = { caption: string; footer: boolean; selected: boolean };

export const Default = meta.type<{ args: TableArgs }>().story({
    args: { caption: 'Teams with access to the platform', footer: true, selected: false },
    argTypes: {
        caption: { control: 'text', description: 'Empty: no caption' },
        footer: { control: 'boolean' },
        selected: { control: 'boolean', description: '`data-state="selected"` on the first row' }
    },
    render: ({ caption, footer, selected }) => (
        <Table className="max-w-md" aria-label={caption ? undefined : 'Teams'}>
            {caption && <TableCaption>{caption}</TableCaption>}
            <TableHeader>
                <TableRow>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Members</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {TEAMS.map((team, index) => (
                    <TableRow key={team.name} data-state={selected && index === 0 ? 'selected' : undefined}>
                        <TableCell className="font-medium">{team.name}</TableCell>
                        <TableCell className="text-right tabular-nums">{team.members}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
            {footer && (
                <TableFooter>
                    <TableRow>
                        <TableCell>Total</TableCell>
                        <TableCell className="text-right tabular-nums">{TEAMS.reduce((total, team) => total + team.members, 0)}</TableCell>
                    </TableRow>
                </TableFooter>
            )}
        </Table>
    )
});
