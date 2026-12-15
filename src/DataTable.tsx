import { cn } from 'cn';
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDownIcon, EllipsisIcon, ListFilterIcon, SearchIcon, XIcon } from 'lucide-react';
import { Children, type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { EmptyState } from './Feedback.tsx';
import { Badge } from './primitives/badge.tsx';
import { Button } from './primitives/button.tsx';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLinkItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from './primitives/dropdown-menu.tsx';
import { Input } from './primitives/input.tsx';
import { NativeSelect, NativeSelectOption } from './primitives/native-select.tsx';
import { Skeleton } from './primitives/skeleton.tsx';
import { TableBody, TableCell, TableHead, TableRow } from './primitives/table.tsx';
import { pageCountOf, type SortDirection } from './table/table-state.ts';

type SortableTableHeadProps = Omit<ComponentProps<'th'>, 'align'> & {
    /** Undefined while the table is sorted on another column, or not sorted. */
    direction?: SortDirection;
    onSort: () => void;
    /** `end` for numeric columns: the icon goes before the label, which stays flush with the cells. */
    align?: 'start' | 'end';
};

/** Column header that sorts the table on that column. */
export function SortableTableHead({ direction, onSort, align = 'start', children, className, ...props }: SortableTableHeadProps) {
    const Icon = direction === 'ascending' ? ArrowUpIcon : direction === 'descending' ? ArrowDownIcon : ChevronsUpDownIcon;
    return (
        <TableHead
            data-slot="table-sort-head"
            data-direction={direction}
            data-align={align}
            aria-sort={direction}
            className={cn('group/sort-head px-1 data-[align=end]:text-right', className)}
            {...props}
        >
            <button
                type="button"
                data-slot="table-sort-button"
                onClick={onSort}
                className="inline-flex h-7 items-center gap-1 rounded-md px-1 font-medium outline-none group-data-[align=end]/sort-head:flex-row-reverse hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-3.5 [&_svg]:shrink-0 group-not-data-direction/sort-head:[&_svg]:text-muted-foreground"
            >
                {children}
                <Icon aria-hidden />
            </button>
        </TableHead>
    );
}

/** Bar above a table: search and filters first, then actions pushed to the end by `TableToolbarActions`. */
export function TableToolbar({ className, ...props }: ComponentProps<'div'>) {
    return <div data-slot="table-toolbar" className={cn('flex flex-wrap items-center gap-2', className)} {...props} />;
}

/** Actions of a table toolbar, kept to the end of the bar. */
export function TableToolbarActions({ className, ...props }: ComponentProps<'div'>) {
    return <div data-slot="table-toolbar-actions" className={cn('ml-auto flex flex-wrap items-center gap-2', className)} {...props} />;
}

type TableSearchProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'ref'> & {
    value: string;
    onValueChange: (value: string) => void;
    /**
     * Milliseconds of typing pause before `onValueChange`, so a search sent to the API waits for the user to stop typing.
     * A reset to the value already committed cannot be seen from the props: change the `key` to drop the text still waiting.
     */
    delay?: number;
    /** Accessible name of the button that empties the field. */
    clearLabel: string;
};

/** Search field of a table; give it an `aria-label` or a visible label. */
export function TableSearch({ value, onValueChange, delay = 0, clearLabel, className, onKeyDown, ...props }: TableSearchProps) {
    const [draft, setDraft] = useState(value);
    const [shown, setShown] = useState(value);
    const [sent, setSent] = useState(value);
    const [resets, setResets] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    // Runs on unmount and on each outside reset, so text still waiting is not sent over the new value.
    useEffect(() => () => clearTimeout(timer.current), [resets]);

    // The value coming back from our own `onValueChange` must not overwrite what was typed since;
    // any other value comes from the caller, for instance when resetting the table.
    if (value !== shown) {
        setShown(value);
        if (value !== sent) {
            setSent(value);
            setDraft(value);
            setResets(count => count + 1);
        }
    }

    function send(next: string) {
        setSent(next);
        onValueChange(next);
    }

    function handleChange(next: string) {
        setDraft(next);
        clearTimeout(timer.current);
        if (delay > 0 && next !== '') timer.current = setTimeout(() => send(next), delay);
        else send(next);
    }

    function handleClear() {
        handleChange('');
        inputRef.current?.focus();
    }

    return (
        <div data-slot="table-search" className={cn('relative w-full sm:max-w-xs', className)}>
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                ref={inputRef}
                type="search"
                value={draft}
                onChange={event => handleChange(event.target.value)}
                onKeyDown={event => {
                    onKeyDown?.(event);
                    // Escape empties the field without also closing a dialog the table sits in.
                    if (event.key === 'Escape' && draft !== '' && !event.defaultPrevented) {
                        event.preventDefault();
                        event.stopPropagation();
                        handleChange('');
                    }
                }}
                className="pr-8 pl-8 [&::-webkit-search-cancel-button]:appearance-none"
                {...props}
            />
            {draft !== '' && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={clearLabel}
                    onClick={handleClear}
                    data-slot="table-search-clear"
                    className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                >
                    <XIcon />
                </Button>
            )}
        </div>
    );
}

export type FilterOption<V extends string> = { value: V; label: ReactNode };

type TableFilterProps<V extends string> = {
    label: ReactNode;
    options: readonly FilterOption<V>[];
    /** Values chosen; empty or undefined lets every row through. */
    value: readonly V[] | undefined;
    onValueChange: (value: V[] | undefined) => void;
    /** Text of the item that unchecks every option; the item is hidden without it. */
    clearLabel?: ReactNode;
    className?: string;
};

/** Multiple-choice filter of a table toolbar, such as a status or a team. */
export function TableFilter<V extends string>({ label, options, value = [], onValueChange, clearLabel, className }: TableFilterProps<V>) {
    function handleCheckedChange(option: V, checked: boolean) {
        const next = checked ? [...value, option] : value.filter(chosen => chosen !== option);
        onValueChange(next.length > 0 ? next : undefined);
    }
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                data-slot="table-filter"
                data-active={value.length > 0 || undefined}
                render={<Button variant="outline" className={cn('border-dashed data-active:border-solid', className)} />}
            >
                <ListFilterIcon />
                {label}
                {value.length > 0 && (
                    <Badge variant="secondary" className="tabular-nums">
                        {value.length}
                    </Badge>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-auto min-w-44" align="start">
                <DropdownMenuGroup>
                    {options.map(option => (
                        <DropdownMenuCheckboxItem
                            key={option.value}
                            checked={value.includes(option.value)}
                            onCheckedChange={checked => handleCheckedChange(option.value, checked)}
                        >
                            {option.label}
                        </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuGroup>
                {clearLabel && value.length > 0 && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onValueChange(undefined)}>{clearLabel}</DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export type PaginationRange = { from: number; to: number; total: number };

type TablePaginationProps = Omit<ComponentProps<'nav'>, 'children'> & {
    /** 1-based. */
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    /** Shows the page size choice when given with `onPageSizeChange`. */
    pageSizes?: readonly number[];
    onPageSizeChange?: (pageSize: number) => void;
    /** Text describing the rows shown, such as "21–40 of 132". */
    summary?: (range: PaginationRange) => ReactNode;
    labels: { previous: string; next: string; pageSize?: ReactNode };
};

/** Page navigation under a table, for rows paginated in the browser or by the API. */
export function TablePagination({
    page,
    pageSize,
    total,
    onPageChange,
    pageSizes,
    onPageSizeChange,
    summary,
    labels,
    className,
    ...props
}: TablePaginationProps) {
    const sizeId = useId();
    const pageCount = pageCountOf(total, pageSize);
    // The requested page may lie past the end, for instance when the API total shrinks under it.
    const current = Math.min(Math.max(1, page), pageCount);
    const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
    const to = Math.min(current * pageSize, total);
    // A select without the current size would show the first option and ignore its choice.
    const sizes = pageSizes && !pageSizes.includes(pageSize) ? [...pageSizes, pageSize].toSorted((a, b) => a - b) : pageSizes;
    return (
        <nav data-slot="table-pagination" className={cn('flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground', className)} {...props}>
            {summary && (
                <p data-slot="table-pagination-summary" className="tabular-nums">
                    {summary({ from, to, total })}
                </p>
            )}
            <div className="ml-auto flex items-center gap-4">
                {sizes && onPageSizeChange && (
                    <div className="flex items-center gap-2">
                        {labels.pageSize && <label htmlFor={sizeId}>{labels.pageSize}</label>}
                        <NativeSelect id={sizeId} size="sm" value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
                            {sizes.map(size => (
                                <NativeSelectOption key={size} value={size}>
                                    {size}
                                </NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </div>
                )}
                <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon-sm" aria-label={labels.previous} disabled={current <= 1} onClick={() => onPageChange(current - 1)}>
                        <ChevronLeftIcon />
                    </Button>
                    <span data-slot="table-pagination-page" className="min-w-12 text-center tabular-nums">
                        {current} / {pageCount}
                    </span>
                    <Button variant="outline" size="icon-sm" aria-label={labels.next} disabled={current >= pageCount} onClick={() => onPageChange(current + 1)}>
                        <ChevronRightIcon />
                    </Button>
                </div>
            </div>
        </nav>
    );
}

type TableEmptyProps = Omit<ComponentProps<typeof EmptyState>, 'size'> & {
    /** Number of columns of the table, so the row spans all of them. */
    colSpan: number;
};

/** Table body row shown instead of the rows when there are none, or when none matches the search and filters. */
export function TableEmpty({ colSpan, ...props }: TableEmptyProps) {
    return (
        <TableRow data-slot="table-empty" className="hover:bg-transparent">
            <TableCell colSpan={colSpan} className="whitespace-normal">
                <EmptyState size="sm" {...props} />
            </TableCell>
        </TableRow>
    );
}

// Varied by position rather than at random, so the render stays pure and the rows read as text.
const SKELETON_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/12'];

type TableSkeletonProps = Omit<ComponentProps<'tbody'>, 'children'> & {
    /** Number of placeholder rows. */
    rows?: number;
    /** Number of columns of the table, one skeleton per cell. */
    columns: number;
    /** Text read by screen readers while the rows load, such as "Loading members…". */
    label: ReactNode;
};

/** Table body shown in place of `TableBody` while the rows load, under the real header so the table does not jump. */
export function TableSkeleton({ rows = 5, columns, label, className, ...props }: TableSkeletonProps) {
    return (
        <TableBody data-slot="table-skeleton" aria-busy className={className} {...props}>
            {Array.from({ length: rows }, (_, row) => (
                <TableRow key={row} className="hover:bg-transparent">
                    {Array.from({ length: columns }, (_, column) => (
                        <TableCell key={column}>
                            {row === 0 && column === 0 && <span className="sr-only">{label}</span>}
                            {/* With its margins, the skeleton fills the line box of the `text-sm` cells. */}
                            <Skeleton aria-hidden className={cn('my-0.5 h-4', SKELETON_WIDTHS[(row + column) % SKELETON_WIDTHS.length])} />
                        </TableCell>
                    ))}
                </TableRow>
            ))}
        </TableBody>
    );
}

type TableRowActionsProps = ComponentProps<'div'> & {
    /** Accessible name of the "⋯" menu button, with the row's name so each row's button differs ("Actions for hr-support"). */
    label: string;
    /** Main action of the row, shown as a button before the menu (the app's `Button size="sm"`). */
    primary?: ReactNode;
};

/** Actions of a table row: an optional main button, the others in a "⋯" menu of `TableRowAction`, `TableRowActionLink` and `TableRowActionsSeparator`. */
export function TableRowActions({ label, primary, children, className, ...props }: TableRowActionsProps) {
    // A row may only have its main action: no menu button opening an empty menu.
    const hasMenu = Children.toArray(children).length > 0;
    return (
        <div data-slot="table-row-actions" className={cn('flex items-center justify-end gap-1', className)} {...props}>
            {primary}
            {hasMenu && (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        data-slot="table-row-actions-trigger"
                        render={<Button variant="ghost" size="icon-sm" aria-label={label} className="text-muted-foreground aria-expanded:bg-muted" />}
                    >
                        <EllipsisIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-auto min-w-40" align="end">
                        {children}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
    );
}

type TableRowActionProps = Omit<ComponentProps<typeof DropdownMenuItem>, 'variant' | 'inset'> & {
    /** Deletes or revokes: red, and best placed last after a `TableRowActionsSeparator`. */
    destructive?: boolean;
};

/** Action of a row's menu run by `onClick`, with an optional leading icon in its children. */
export function TableRowAction({ destructive, ...props }: TableRowActionProps) {
    return <DropdownMenuItem data-slot="table-row-action" variant={destructive ? 'destructive' : 'default'} {...props} />;
}

type TableRowActionLinkProps = Omit<ComponentProps<typeof DropdownMenuLinkItem>, 'variant' | 'inset'> & {
    destructive?: boolean;
};

/** Link of a row's menu: `href`, or the router's link through `render`. */
export function TableRowActionLink({ destructive, ...props }: TableRowActionLinkProps) {
    return <DropdownMenuLinkItem data-slot="table-row-action-link" variant={destructive ? 'destructive' : 'default'} {...props} />;
}

/** Line between groups of a row's menu, such as before a destructive action. */
export function TableRowActionsSeparator(props: ComponentProps<typeof DropdownMenuSeparator>) {
    return <DropdownMenuSeparator data-slot="table-row-actions-separator" {...props} />;
}
