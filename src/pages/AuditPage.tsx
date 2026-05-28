import { useMemo } from 'react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';
import { useCan } from '../hooks/access';
import { useAuditEntries, useAuditFilterActions, useAuditFilters } from '../stores/auditStore';
import { useEntitiesStore } from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';

export function AuditPage() {
  const canViewAudit = useCan('audit.read');
  const entries = useAuditEntries();
  const filters = useAuditFilters();
  const setAuditFilters = useAuditFilterActions();
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const tenant = useEntitiesStore((state) => state.tenantsById[tenantId]);
  const usersById = useEntitiesStore((state) => state.usersById);

  const summary = useMemo(() => {
    const grouped = entries.reduce<Record<string, number>>((acc, entry) => {
      acc[entry.action] = (acc[entry.action] ?? 0) + 1;
      return acc;
    }, {});
    return Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [entries]);

  const handleFilterChange = (key: 'action' | 'entity' | 'date', value: string) => {
    setAuditFilters({ [key]: value || undefined });
  };

  const clearFilters = () => setAuditFilters({ action: undefined, entity: undefined, date: undefined });

  if (!canViewAudit) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
          <CardDescription>You do not have permission to view audit entries.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Audit Trail"
        subtitle={`Tracking activity for ${tenant?.name ?? 'tenant'}`}
        actions={<Badge variant="outline">{entries.length} entries</Badge>}
      />
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Filter by action, entity, or date (local timezone).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <label className="flex flex-col text-sm">
            <span className="text-muted">Action contains</span>
            <input
              className="rounded-xl border border-border bg-background px-3 py-2"
              value={filters.action ?? ''}
              onChange={(event) => handleFilterChange('action', event.target.value)}
              placeholder="job.assign"
            />
          </label>
          <label className="flex flex-col text-sm">
            <span className="text-muted">Entity contains</span>
            <input
              className="rounded-xl border border-border bg-background px-3 py-2"
              value={filters.entity ?? ''}
              onChange={(event) => handleFilterChange('entity', event.target.value)}
              placeholder="job-1003"
            />
          </label>
          <label className="flex flex-col text-sm">
            <span className="text-muted">Date</span>
            <input
              type="date"
              className="rounded-xl border border-border bg-background px-3 py-2"
              value={filters.date ?? ''}
              onChange={(event) => handleFilterChange('date', event.target.value)}
            />
          </label>
          <div className="flex items-end">
            <Button variant="secondary" onClick={clearFilters} className="w-full">
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Only tenant-scoped entries are visible.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-2">Timestamp</th>
                <th className="px-4 py-2">Action</th>
                <th className="px-4 py-2">Entity</th>
                <th className="px-4 py-2">Actor</th>
                <th className="px-4 py-2">Meta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-4 py-3 text-muted">{new Date(entry.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-semibold text-text">{entry.action}</td>
                  <td className="px-4 py-3">{entry.entity ?? '—'}</td>
                  <td className="px-4 py-3 text-muted">
                    {usersById[entry.actorUserId]?.name ?? entry.actorUserId}
                  </td>
                  <td className="px-4 py-3">
                    <pre className="whitespace-pre-wrap rounded-xl bg-background px-3 py-2 text-xs text-muted">
                      {entry.meta ? JSON.stringify(entry.meta, null, 2) : '—'}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Top Actions</CardTitle>
          <CardDescription>Most frequent actions in current view.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {summary.map(([action, count]) => (
            <Badge key={action} variant="outline">
              {action} · {count}
            </Badge>
          ))}
          {summary.length === 0 && <p className="text-sm text-muted">No activity for current filters.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
