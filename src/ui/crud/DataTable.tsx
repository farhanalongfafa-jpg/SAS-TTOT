import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { TextInput } from './FormFields';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  renderActions?: (row: T) => ReactNode;
  searchableText?: (row: T) => string;
  emptyState?: ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  onRowClick,
  renderActions,
  searchableText,
  emptyState,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');

  const filteredRows = useMemo(() => {
    if (!search) return rows;
    const term = search.toLowerCase();
    return rows.filter((row) => {
      const haystack = searchableText ? searchableText(row) : JSON.stringify(row);
      return haystack.toLowerCase().includes(term);
    });
  }, [rows, search, searchableText]);

  return (
    <div className="rounded-card border border-border bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <TextInput
          label="Search"
          hideLabel
          value={search}
          onChange={setSearch}
          placeholder="Search…"
          className="max-w-xs"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-background/70 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={cn('px-4 py-3 font-semibold', column.className)}>
                  {column.header}
                </th>
              ))}
              {renderActions ? <th className="px-4 py-3 text-right">Actions</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/80">
            {filteredRows.map((row) => {
              const rowId = getRowId(row);
              const clickable = Boolean(onRowClick);
              return (
                <tr
                  key={rowId}
                  className={cn(
                    'transition-colors',
                    clickable ? 'cursor-pointer hover:bg-background/80' : 'cursor-default',
                  )}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((column) => (
                    <td key={`${rowId}-${column.key}`} className={cn('px-4 py-3', column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                  {renderActions ? (
                    <td className="px-4 py-3 text-right" onClick={(event) => event.stopPropagation()}>
                      {renderActions(row)}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredRows.length === 0 && (
          <div className="px-6 py-10 text-center text-sm text-muted">{emptyState ?? 'No data available.'}</div>
        )}
      </div>
    </div>
  );
}
