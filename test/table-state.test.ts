import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { activeFilterCount, includesChoice, matchesText, pageCountOf, type TableState, viewRows } from '../src/table/table-state.ts';

type Row = { name: string; size?: number | null; team: string };

const ROWS: Row[] = [
    { name: 'Élodie', size: 10, team: 'Design' },
    { name: 'marc', size: 2, team: 'Platform' },
    { name: 'Zoé', size: null, team: 'Design' },
    { name: 'amir', size: 30, team: 'Data' }
];

const STATE: TableState<'name' | 'size', { team: string[] }> = { query: '', filters: {}, page: 1, pageSize: 10 };

const OPTIONS = {
    search: (row: Row, query: string) => matchesText(query, row.name, row.team),
    filter: (row: Row, filters: Partial<{ team: string[] }>) => includesChoice(filters.team, row.team),
    sortBy: { name: (row: Row) => row.name, size: (row: Row) => row.size }
};

const names = (rows: Row[]) => rows.map(row => row.name);

describe('viewRows', () => {
    test('sorts text without regard to case or accents', () => {
        const view = viewRows(ROWS, { ...STATE, sort: { key: 'name', direction: 'ascending' } }, OPTIONS);
        assert.deepEqual(names(view.rows), ['amir', 'Élodie', 'marc', 'Zoé']);
    });

    test('keeps empty values last in both directions', () => {
        const ascending = viewRows(ROWS, { ...STATE, sort: { key: 'size', direction: 'ascending' } }, OPTIONS);
        const descending = viewRows(ROWS, { ...STATE, sort: { key: 'size', direction: 'descending' } }, OPTIONS);
        assert.deepEqual(names(ascending.rows), ['marc', 'Élodie', 'amir', 'Zoé']);
        assert.deepEqual(names(descending.rows), ['amir', 'Élodie', 'marc', 'Zoé']);
    });

    test('filters, then searches', () => {
        const view = viewRows(ROWS, { ...STATE, query: ' ZOE ', filters: { team: ['Design'] } }, OPTIONS);
        assert.deepEqual(names(view.rows), ['Zoé']);
        assert.equal(view.total, 1);
    });

    test('paginates and brings an out-of-range page back', () => {
        const view = viewRows(ROWS, { ...STATE, page: 9, pageSize: 3 }, OPTIONS);
        assert.equal(view.pageCount, 2);
        assert.equal(view.page, 2);
        assert.deepEqual(names(view.rows), ['amir']);
        assert.equal(view.total, 4);
    });

    test('leaves the rows untouched', () => {
        const rows = [...ROWS];
        viewRows(rows, { ...STATE, sort: { key: 'name', direction: 'descending' } }, OPTIONS);
        assert.deepEqual(rows, ROWS);
    });
});

describe('table helpers', () => {
    test('pageCountOf counts at least one page', () => {
        assert.equal(pageCountOf(0, 10), 1);
        assert.equal(pageCountOf(21, 10), 3);
    });

    test('activeFilterCount ignores absent and empty filters', () => {
        assert.equal(activeFilterCount({ team: [], status: undefined, owner: 'me', tags: ['a'] }), 2);
    });

    test('includesChoice lets everything through when nothing is chosen', () => {
        assert.equal(includesChoice(undefined, 'a'), true);
        assert.equal(includesChoice([], 'a'), true);
        assert.equal(includesChoice(['b'], 'a'), false);
    });

    test('matchesText skips missing texts', () => {
        assert.equal(matchesText('elo', null, undefined, 'Élodie'), true);
        assert.equal(matchesText('x', null), false);
    });
});
