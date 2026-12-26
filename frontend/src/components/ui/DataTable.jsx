import EmptyState from './EmptyState.jsx';
import Spinner from './Spinner.jsx';

export default function DataTable({
  columns = [],
  rows = [],
  keyField = 'id',
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription,
}) {
  if (loading) {
    return (
      <div className="py-12 flex justify-center bg-surface rounded-xl border border-border-subtle">
        <Spinner label="Loading data..." />
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="bg-surface rounded-xl border border-border-subtle shadow-[0_4px_20px_-4px_rgba(2,6,23,0.4)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-subtle bg-elevated/60">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted whitespace-nowrap ${
                    col.headerClassName || ''
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-sm">
            {rows.map((row, rowIndex) => (
              <tr
                key={row[keyField] ?? rowIndex}
                className="hover:bg-hover/70 transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-ink align-middle ${
                      col.cellClassName || ''
                    }`}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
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
