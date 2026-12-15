import {
    SortableTableHead,
    TableEmpty,
    TableFilter,
    TablePagination,
    TableRowAction,
    TableRowActionLink,
    TableRowActions,
    TableRowActionsSeparator,
    TableSearch,
    TableSkeleton,
    TableToolbar,
    TableToolbarActions
} from 'core-ui/DataTable';
import { Button } from 'core-ui/primitives/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from 'core-ui/primitives/table';
import { activeFilterCount, includesChoice, matchesText, type TableState, type TableView, useTableState, viewRows } from 'core-ui/table';
import { type Tone, ToneBadge } from 'core-ui/ToneBadge';
import { ArrowUpRightIcon, BotIcon, CopyIcon, InboxIcon, PlusIcon, SearchXIcon, Trash2Icon, UsersIcon } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import preview from '../.storybook/preview.tsx';

type Member = { name: string; team: string; status: 'active' | 'invited' | 'inactive'; commits: number };
type Column = 'name' | 'team' | 'commits';
type Filters = { status: Member['status'][]; team: string[] };

const STATUSES: Member['status'][] = ['active', 'invited', 'inactive'];
const TONES: Record<Member['status'], Tone> = { active: 'ok', invited: 'warn', inactive: 'neutral' };
const FIRST_NAMES = ['Élodie', 'Marc', 'Zoé', 'Amir', 'Inès', 'Hugo', 'Léa'];
const TEAMS = ['Design', 'Platform', 'Mobile', 'Data', 'Support'];

const MEMBERS: Member[] = Array.from({ length: 87 }, (_, index) => ({
    name: `${FIRST_NAMES[index % FIRST_NAMES.length]} ${index + 1}`,
    team: TEAMS[index % TEAMS.length] ?? '',
    status: STATUSES[index % STATUSES.length] ?? 'active',
    commits: (index * 7919) % 1000
}));

const SORT_BY = { name: (member: Member) => member.name, team: (member: Member) => member.team, commits: (member: Member) => member.commits };

const VIEW_OPTIONS = {
    search: (member: Member, query: string) => matchesText(query, member.name, member.team),
    filter: (member: Member, filters: Partial<Filters>) => includesChoice(filters.status, member.status) && includesChoice(filters.team, member.team),
    sortBy: SORT_BY
};

const meta = preview.meta({
    title: 'Components/DataTable',
    parameters: { layout: 'padded' }
});

function MembersTable({
    view,
    state,
    table,
    page,
    pending,
    searchDelay
}: {
    view: Pick<TableView<Member>, 'rows' | 'total'>;
    /** The view's page in the browser, where it is clamped; the requested page with an API. */
    page: number;
    state: TableState<Column, Filters>;
    table: ReturnType<typeof useTableState<Column, Filters>>;
    pending?: boolean;
    /** Only an API needs it: in the browser each keystroke filters at once. */
    searchDelay?: number;
}) {
    const directionOf = (column: Column) => (state.sort?.key === column ? state.sort.direction : undefined);
    return (
        <div className="flex w-full max-w-3xl flex-col gap-3">
            <TableToolbar>
                <TableSearch
                    value={state.query}
                    onValueChange={table.setQuery}
                    delay={searchDelay}
                    clearLabel="Clear search"
                    placeholder="Name or team"
                    aria-label="Search members"
                />
                <TableFilter
                    label="Status"
                    options={STATUSES.map(status => ({ value: status, label: status }))}
                    value={state.filters.status}
                    onValueChange={status => table.setFilter('status', status)}
                    clearLabel="Clear"
                />
                <TableFilter
                    label="Team"
                    options={TEAMS.map(team => ({ value: team, label: team }))}
                    value={state.filters.team}
                    onValueChange={team => table.setFilter('team', team)}
                    clearLabel="Clear"
                />
                {activeFilterCount(state.filters) > 0 && (
                    <Button variant="ghost" onClick={table.clearFilters}>
                        Reset filters
                    </Button>
                )}
                <TableToolbarActions>
                    <Button>
                        <PlusIcon /> Invite
                    </Button>
                </TableToolbarActions>
            </TableToolbar>
            <Table aria-label="Members" aria-busy={pending} className="aria-busy:opacity-60">
                <TableHeader>
                    <TableRow>
                        <SortableTableHead direction={directionOf('name')} onSort={() => table.toggleSort('name')}>
                            Name
                        </SortableTableHead>
                        <SortableTableHead direction={directionOf('team')} onSort={() => table.toggleSort('team')}>
                            Team
                        </SortableTableHead>
                        <TableHead>Status</TableHead>
                        <SortableTableHead direction={directionOf('commits')} onSort={() => table.toggleSort('commits')} align="end">
                            Commits
                        </SortableTableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {view.rows.length === 0 && !pending ? (
                        <TableEmpty
                            colSpan={4}
                            icon={<SearchXIcon />}
                            title="No member matches"
                            description="Try another name or team, or clear the filters."
                            action={
                                activeFilterCount(state.filters) > 0 ? (
                                    <Button variant="outline" size="sm" onClick={table.clearFilters}>
                                        Clear filters
                                    </Button>
                                ) : null
                            }
                        />
                    ) : (
                        view.rows.map(member => (
                            <TableRow key={member.name}>
                                <TableCell className="font-medium">{member.name}</TableCell>
                                <TableCell>{member.team}</TableCell>
                                <TableCell>
                                    <ToneBadge tone={TONES[member.status]}>{member.status}</ToneBadge>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">{member.commits}</TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
            <TablePagination
                aria-label="Members pages"
                page={page}
                pageSize={state.pageSize}
                total={view.total}
                onPageChange={table.setPage}
                pageSizes={[10, 25, 50]}
                onPageSizeChange={table.setPageSize}
                summary={({ from, to, total }) => `${from}–${to} of ${total}`}
                labels={{ previous: 'Previous page', next: 'Next page', pageSize: 'Rows per page' }}
            />
        </div>
    );
}

function ClientSide() {
    const table = useTableState<Column, Filters>({ defaultValue: { pageSize: 10 } });
    const query = useDeferredValue(table.state.query);
    const view = viewRows(MEMBERS, { ...table.state, query }, VIEW_OPTIONS);
    return <MembersTable view={view} page={view.page} state={table.state} table={table} />;
}

export const Client = meta.story({
    name: 'Client side',
    render: () => <ClientSide />
});

// Stands for the API: it searches, sorts and paginates, and answers after a delay.
function fetchMembers(state: TableState<Column, Filters>, signal: AbortSignal): Promise<TableView<Member>> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(viewRows(MEMBERS, state, VIEW_OPTIONS)), 400);
        signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(signal.reason);
        });
    });
}

function ServerSide() {
    const table = useTableState<Column, Filters>({ defaultValue: { pageSize: 10 } });
    const { state } = table;
    const [result, setResult] = useState<{ for: TableState<Column, Filters>; view: TableView<Member> }>();
    useEffect(() => {
        const controller = new AbortController();
        fetchMembers(state, controller.signal).then(
            view => setResult({ for: state, view }),
            () => {}
        );
        return () => controller.abort();
    }, [state]);
    const view = result?.view ?? { rows: [], total: 0 };
    // The page comes from the state, not the last answer, so quick clicks on next don't ask twice for the same page.
    return <MembersTable view={view} page={state.page} state={state} table={table} pending={result?.for !== state} searchDelay={300} />;
}

export const Server = meta.story({
    name: 'Server side',
    render: () => <ServerSide />
});

// Any node fits `icon`: the story offers a few lucide icons to compare.
const ICONS = { none: null, users: <UsersIcon />, bot: <BotIcon />, inbox: <InboxIcon />, searchX: <SearchXIcon /> };

type NoRowsArgs = { title: string; description: string; icon: keyof typeof ICONS; action: boolean; actionLabel: string };

export const NoRows = meta.type<{ args: NoRowsArgs }>().story({
    name: 'No row',
    args: {
        title: 'No member yet',
        description: 'Invite the first members of the team: they show up here once they accept.',
        icon: 'users',
        action: true,
        actionLabel: 'Invite a member'
    },
    argTypes: {
        title: { control: 'text' },
        description: { control: 'text' },
        icon: { control: 'select', options: Object.keys(ICONS) },
        action: { control: 'boolean' },
        actionLabel: { control: 'text', if: { arg: 'action' } }
    },
    render: ({ title, description, icon, action, actionLabel }) => (
        <Table className="max-w-3xl">
            <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Commits</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableEmpty
                    colSpan={4}
                    icon={ICONS[icon]}
                    title={title}
                    description={description}
                    action={
                        action ? (
                            <Button size="sm">
                                <PlusIcon />
                                {actionLabel}
                            </Button>
                        ) : null
                    }
                />
            </TableBody>
        </Table>
    )
});

type LoadingArgs = { rows: number; label: string };

export const Loading = meta.type<{ args: LoadingArgs }>().story({
    name: 'Loading',
    args: { rows: 5, label: 'Loading members…' },
    argTypes: {
        rows: { control: { type: 'number', min: 1, max: 20 } },
        label: { control: 'text' }
    },
    render: ({ rows, label }) => (
        <Table className="max-w-3xl">
            <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Commits</TableHead>
                </TableRow>
            </TableHeader>
            <TableSkeleton rows={rows} columns={4} label={label} />
        </Table>
    )
});

const AGENTS = [
    { name: 'hr-support', status: 'draft' },
    { name: 'invoice-checker', status: 'ready' },
    { name: 'onboarding-guide', status: 'draft' }
] as const;

type RowActionsArgs = {
    label: string;
    primary: boolean;
    primaryLabel: string;
    menu: boolean;
    icons: boolean;
    linkLabel: string;
    duplicateLabel: string;
    separator: boolean;
    deleteLabel: string;
    destructive: boolean;
};

export const RowActions = meta.type<{ args: RowActionsArgs }>().story({
    name: 'Row actions',
    args: {
        label: 'Actions for',
        primary: true,
        primaryLabel: 'Declare ready',
        menu: true,
        icons: true,
        linkLabel: 'Open in chat',
        duplicateLabel: 'Duplicate',
        separator: true,
        deleteLabel: 'Delete',
        destructive: true
    },
    argTypes: {
        label: { control: 'text', description: 'Prefix of the menu button label, followed by the row name' },
        primary: { control: 'boolean' },
        primaryLabel: { control: 'text', if: { arg: 'primary' } },
        menu: { control: 'boolean' },
        icons: { control: 'boolean', if: { arg: 'menu' } },
        linkLabel: { control: 'text', if: { arg: 'menu' } },
        duplicateLabel: { control: 'text', if: { arg: 'menu' } },
        separator: { control: 'boolean', if: { arg: 'menu' } },
        deleteLabel: { control: 'text', if: { arg: 'menu' } },
        destructive: { control: 'boolean', if: { arg: 'menu' } }
    },
    render: ({ label, primary, primaryLabel, menu, icons, linkLabel, duplicateLabel, separator, deleteLabel, destructive }) => (
        <Table className="max-w-2xl">
            <TableHeader>
                <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>
                        <span className="sr-only">Actions</span>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {AGENTS.map(agent => (
                    <TableRow key={agent.name}>
                        <TableCell className="font-medium">{agent.name}</TableCell>
                        <TableCell>
                            <ToneBadge tone={agent.status === 'ready' ? 'ok' : 'neutral'}>{agent.status}</ToneBadge>
                        </TableCell>
                        <TableCell>
                            <TableRowActions
                                label={`${label} ${agent.name}`}
                                primary={
                                    primary &&
                                    agent.status === 'draft' && (
                                        <Button size="sm" variant="outline">
                                            {primaryLabel}
                                        </Button>
                                    )
                                }
                            >
                                {menu && (
                                    <>
                                        <TableRowActionLink href={`#chat-${agent.name}`}>
                                            {icons && <ArrowUpRightIcon />}
                                            {linkLabel}
                                        </TableRowActionLink>
                                        <TableRowAction onClick={() => {}}>
                                            {icons && <CopyIcon />}
                                            {duplicateLabel}
                                        </TableRowAction>
                                        {separator && <TableRowActionsSeparator />}
                                        <TableRowAction destructive={destructive} onClick={() => {}}>
                                            {icons && <Trash2Icon />}
                                            {deleteLabel}
                                        </TableRowAction>
                                    </>
                                )}
                            </TableRowActions>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
});
