import { useLayoutEffect, useRef, useState } from 'react';

export type SortDirection = 'ascending' | 'descending';

export type TableSort<K extends string = string> = { key: K; direction: SortDirection };

/** Filter values by name, shaped by the web-app: a list of chosen values, a boolean, a date range… */
export type TableFilters = Record<string, unknown>;

/** What a table shows: the same state drives a list filtered in the browser or by the API. */
export type TableState<K extends string = string, F extends TableFilters = TableFilters> = {
    sort?: TableSort<K>;
    query: string;
    /** An absent filter lets every row through. */
    filters: Partial<F>;
    /** 1-based. */
    page: number;
    pageSize: number;
};

export type TableStateOptions<K extends string, F extends TableFilters> = {
    defaultValue?: Partial<TableState<K, F>>;
    /** Controlled mode, for instance to keep the state in the address. */
    value?: TableState<K, F>;
    onValueChange?: (value: TableState<K, F>) => void;
};

/** Sort, search and pagination state of a table, with the page reset whenever the rows change. */
export function useTableState<K extends string = string, F extends TableFilters = TableFilters>({
    defaultValue,
    value,
    onValueChange
}: TableStateOptions<K, F> = {}) {
    const [internal, setInternal] = useState<TableState<K, F>>(() => withDefaults(defaultValue));
    const state = value ?? internal;
    // Updates read this rather than `state`, so one from a stale closure such as a debounce timer builds
    // on the current state, and, uncontrolled, two of them in one event chain build on each other.
    const latest = useRef(state);
    useLayoutEffect(() => {
        latest.current = state;
    }, [state]);

    function update(change: (current: TableState<K, F>) => TableState<K, F>) {
        const next = change(latest.current);
        // Controlled, the parent may refuse the change (a blocked navigation): only the value it gives back counts.
        if (value === undefined) {
            latest.current = next;
            setInternal(next);
        }
        onValueChange?.(next);
    }

    return {
        state,
        toggleSort: (key: K) => update(current => ({ ...current, sort: nextSort(current.sort, key), page: 1 })),
        setSort: (sort: TableSort<K> | undefined) => update(current => ({ ...current, sort, page: 1 })),
        setQuery: (query: string) => update(current => ({ ...current, query, page: 1 })),
        /** `undefined` removes the filter. */
        setFilter: <N extends keyof F>(name: N, filter: F[N] | undefined) =>
            update(current => ({ ...current, filters: withFilter(current.filters, name, filter), page: 1 })),
        clearFilters: () => update(current => ({ ...current, filters: {}, page: 1 })),
        setPage: (page: number) => update(current => ({ ...current, page })),
        setPageSize: (pageSize: number) => update(current => ({ ...current, pageSize, page: 1 }))
    };
}

// Field by field, so a default given as `undefined` (an absent search parameter) keeps the built-in default.
function withDefaults<K extends string, F extends TableFilters>(defaultValue: Partial<TableState<K, F>> = {}): TableState<K, F> {
    return {
        sort: defaultValue.sort,
        query: defaultValue.query ?? '',
        filters: defaultValue.filters ?? {},
        page: defaultValue.page ?? 1,
        pageSize: defaultValue.pageSize ?? 25
    };
}

// A third click goes back to the order the rows came in.
function nextSort<K extends string>(sort: TableSort<K> | undefined, key: K): TableSort<K> | undefined {
    if (sort?.key !== key) return { key, direction: 'ascending' };
    return sort.direction === 'ascending' ? { key, direction: 'descending' } : undefined;
}

function withFilter<F extends TableFilters, N extends keyof F>(filters: Partial<F>, name: N, filter: F[N] | undefined): Partial<F> {
    if (filter !== undefined) return { ...filters, [name]: filter };
    const others = { ...filters };
    delete others[name];
    return others;
}

/** Number of filters set, for a "reset filters" button or a badge. */
export function activeFilterCount(filters: TableFilters): number {
    return Object.values(filters).filter(filter => filter !== undefined && !(Array.isArray(filter) && filter.length === 0)).length;
}

export function pageCountOf(total: number, pageSize: number): number {
    return Math.max(1, Math.ceil(total / pageSize));
}

type SortValue = string | number | bigint | boolean | Date | null | undefined;

export type ViewOptions<T, K extends string, F extends TableFilters> = {
    /** Called only for a non-blank query. */
    search?: (row: T, query: string) => boolean;
    /** Whether the row passes every filter set. */
    filter?: (row: T, filters: Partial<F>) => boolean;
    sortBy?: Partial<Record<K, (row: T) => SortValue>>;
};

export type TableView<T> = {
    rows: T[];
    /** Rows matching the query, all pages included. */
    total: number;
    /** The requested page, brought back within range when the rows shrink. */
    page: number;
    pageCount: number;
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Searches, sorts and paginates rows in the browser, for lists the API sends whole. */
export function viewRows<T, K extends string, F extends TableFilters>(
    rows: readonly T[],
    state: TableState<K, F>,
    { search, filter, sortBy }: ViewOptions<T, K, F> = {}
): TableView<T> {
    const query = state.query.trim();
    const kept = filter ? rows.filter(row => filter(row, state.filters)) : rows;
    const found = search && query ? kept.filter(row => search(row, query)) : kept;
    const valueOf = state.sort && sortBy?.[state.sort.key];
    const sign = state.sort?.direction === 'descending' ? -1 : 1;
    const sorted = valueOf ? found.toSorted((a, b) => compareValues(valueOf(a), valueOf(b), sign)) : found;
    const pageCount = pageCountOf(sorted.length, state.pageSize);
    const page = Math.min(Math.max(1, state.page), pageCount);
    const start = (page - 1) * state.pageSize;
    return { rows: sorted.slice(start, start + state.pageSize), total: sorted.length, page, pageCount };
}

// Empty values, NaN and invalid dates included, stay last whatever the direction.
function compareValues(a: SortValue, b: SortValue, sign: number): number {
    const x = comparable(a);
    const y = comparable(b);
    if (x === undefined || y === undefined) return x === undefined ? (y === undefined ? 0 : 1) : -1;
    // Mixed types are grouped by type, so the comparison stays consistent and the sort stable.
    const typeOfX = typeof x === 'bigint' ? 'number' : typeof x;
    const typeOfY = typeof y === 'bigint' ? 'number' : typeof y;
    if (typeOfX !== typeOfY) return sign * (typeOfX < typeOfY ? -1 : 1);
    if (typeof x === 'string' && typeof y === 'string') return sign * collator.compare(x, y);
    return sign * (x < y ? -1 : x > y ? 1 : 0);
}

function comparable(value: SortValue): string | number | bigint | boolean | undefined {
    const plain = value instanceof Date ? value.getTime() : value;
    return plain == null || Number.isNaN(plain) ? undefined : plain;
}

/** Whether a multiple-choice filter lets the value through: nothing chosen lets everything through. */
export function includesChoice<V>(chosen: readonly V[] | undefined, value: V): boolean {
    return !chosen || chosen.length === 0 || chosen.includes(value);
}

/** Case- and accent-insensitive match of the query in any of the texts. */
export function matchesText(query: string, ...texts: (string | null | undefined)[]): boolean {
    const needle = foldText(query.trim());
    return texts.some(text => text != null && foldText(text).includes(needle));
}

function foldText(text: string): string {
    return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
}
