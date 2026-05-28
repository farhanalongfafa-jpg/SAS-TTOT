import { useState } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';
import {
  useTenantDrivers,
  useEntitiesStore,
} from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useAuditStore } from '../stores/auditStore';

export function DevCrudPage() {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const drivers = useTenantDrivers();
  const [lastDriverId, setLastDriverId] = useState<string | null>(null);
  const createDriver = useEntitiesStore((state) => state.createDriver);
  const updateDriver = useEntitiesStore((state) => state.updateDriver);
  const deleteDriver = useEntitiesStore((state) => state.deleteDriver);
  const lastAudit = useAuditStore((state) => state.auditLogs[0]);

  const handleCreate = () => {
    const created = createDriver({
      tenantId,
      name: `Temp Driver ${Math.random().toString(36).slice(2, 6)}`,
      rating: 4.2,
      status: 'standby',
      shift: 'flex',
    });
    setLastDriverId(created.id);
  };

  const handleUpdate = () => {
    if (!lastDriverId) return;
    updateDriver(lastDriverId, { riskTag: 'demo-updated', status: 'on-duty' });
  };

  const handleDelete = () => {
    if (!lastDriverId) return;
    deleteDriver(lastDriverId);
    setLastDriverId(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Dev CRUD Sandbox"
        subtitle="Quick hooks into driver CRUD to verify audit logging + tenant isolation."
      />
      <div className="flex flex-wrap gap-4">
        <Button onClick={handleCreate}>Create Driver</Button>
        <Button variant="secondary" onClick={handleUpdate} disabled={!lastDriverId}>
          Update Driver
        </Button>
        <Button variant="ghost" onClick={handleDelete} disabled={!lastDriverId}>
          Delete Driver
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Driver Stats</CardTitle>
          <CardDescription>Scoped to current tenant</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>Total drivers: {drivers.length}</p>
          <p>Last driver id: {lastDriverId ?? '—'}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Last Audit Entry</CardTitle>
          <CardDescription>Newest entry at top</CardDescription>
        </CardHeader>
        <CardContent>
          {lastAudit ? (
            <pre className="rounded-2xl bg-background px-4 py-3 text-xs text-muted">
              {JSON.stringify(lastAudit, null, 2)}
            </pre>
          ) : (
            <p className="text-sm text-muted">No audit entries yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
