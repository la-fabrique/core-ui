# Tables: `core-ui/table`

State of a table (sort, search, filters, pagination) and the functions to apply it in the browser. It displays nothing: `core-ui/DataTable` and `core-ui/primitives/table` do.

## Rows filtered in the browser

For a list the API sends whole, `viewRows` applies the state:

```tsx
import { SortableTableHead, TableEmpty, TableFilter, TablePagination, TableSearch, TableToolbar } from 'core-ui/DataTable';
import { Table, TableBody, TableCell, TableHeader, TableRow } from 'core-ui/primitives/table';
import { includesChoice, matchesText, useTableState, viewRows } from 'core-ui/table';

type Member = { id: string; name: string; team: string };
type Column = 'name' | 'team';
type Filters = { team: string[] };

const TEAMS = ['Design', 'Platform'];

export function MembersTable({ members }: { members: Member[] }) {
    const table = useTableState<Column, Filters>({ defaultValue: { pageSize: 10 } });
    const { state } = table;
    const view = viewRows(members, state, {
        search: (member, query) => matchesText(query, member.name, member.team),
        filter: (member, filters) => includesChoice(filters.team, member.team),
        sortBy: { name: member => member.name, team: member => member.team },
    });
    const directionOf = (column: Column) => (state.sort?.key === column ? state.sort.direction : undefined);

    return (
        <>
            <TableToolbar>
                <TableSearch value={state.query} onValueChange={table.setQuery} clearLabel="Clear search" aria-label="Search members" />
                <TableFilter
                    label="Team"
                    options={TEAMS.map(team => ({ value: team, label: team }))}
                    value={state.filters.team}
                    onValueChange={team => table.setFilter('team', team)}
                    clearLabel="Clear"
                />
            </TableToolbar>
            <Table aria-label="Members">
                <TableHeader>
                    <TableRow>
                        <SortableTableHead direction={directionOf('name')} onSort={() => table.toggleSort('name')}>
                            Name
                        </SortableTableHead>
                        <SortableTableHead direction={directionOf('team')} onSort={() => table.toggleSort('team')}>
                            Team
                        </SortableTableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {view.rows.length === 0 ? (
                        <TableEmpty colSpan={2} title="No member matches" />
                    ) : (
                        view.rows.map(member => (
                            <TableRow key={member.id}>
                                <TableCell>{member.name}</TableCell>
                                <TableCell>{member.team}</TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
            <TablePagination
                aria-label="Members pages"
                page={view.page}
                pageSize={state.pageSize}
                total={view.total}
                onPageChange={table.setPage}
                summary={({ from, to, total }) => `${from}–${to} of ${total}`}
                labels={{ previous: 'Previous page', next: 'Next page', pageSize: 'Rows per page' }}
            />
        </>
    );
}
```

- `toggleSort` goes ascending, descending, then back to the original order.
- Changing the sort, the search, a filter or the page size returns to page 1.
- Give `TablePagination` the page of the view (`view.page`), which stays within range when there are fewer rows.
- `matchesText` ignores case and accents. `includesChoice` lets everything through when nothing is chosen.
- Empty values are sorted last in both directions.

## Rows filtered by the API

Skip `viewRows`: send `table.state` (`sort`, `query`, `filters`, `page`, `pageSize`) with your request, and pass `state.page` and the total from the API to `TablePagination`. `TableSearch` takes a `delay` in milliseconds, to avoid one request per keystroke. The "Server side" story of `DataTable` is a complete example.

## State kept by the app

To keep the state elsewhere, in the address for instance, pass `value` and `onValueChange`:

```tsx
import { type TableState, useTableState } from 'core-ui/table';

export function useControlledTable(value: TableState, onValueChange: (value: TableState) => void) {
    return useTableState({ value, onValueChange });
}
```

## Other helpers

- `activeFilterCount(state.filters)`: number of filters set, to show a "Reset filters" button that calls `table.clearFilters`.
- `pageCountOf(total, pageSize)`: number of pages, at least 1.
