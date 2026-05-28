interface ColumnConfig {
  label: string;
  align?: 'left' | 'center' | 'right';
}

interface TableSkeletonProps {
  columns: ColumnConfig[];
  rows?: number;
}

export function TableSkeleton({ columns, rows = 5 }: TableSkeletonProps) {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.label}
                  className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <tr key={`row-${rowIndex}`} className="animate-pulse">
                {columns.map((column, cellIndex) => (
                  <td key={`${column.label}-${cellIndex}`} className="px-6 py-4">
                    <div className="h-4 rounded-full bg-muted/20" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
