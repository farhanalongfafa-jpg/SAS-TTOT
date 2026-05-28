import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui';
import { useEntitiesStore } from '../../stores/entitiesStore';
import { useAuthStore } from '../../stores/authStore';

const privilegedRoles = new Set(['CEO', 'Admin']);

export function DevToolsPanel() {
  const currentTenantId = useAuthStore((state) => state.currentTenantId);
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const currentUser = useEntitiesStore((state) => state.usersById[currentUserId]);
  const jobsTodayCount = useEntitiesStore((state) => {
    const today = new Date().toISOString().slice(0, 10);
    return Object.values(state.jobsById).filter(
      (job) => job.tenantId === currentTenantId && !job.deletedAt && job.departureTime.slice(0, 10) === today,
    ).length;
  });
  const activeVehiclesCount = useEntitiesStore((state) =>
    Object.values(state.vehiclesById).filter(
      (vehicle) =>
        vehicle.tenantId === currentTenantId &&
        !vehicle.deletedAt &&
        ['available', 'en-route', 'AVAILABLE', 'ON_JOB'].includes(vehicle.status),
    ).length,
  );
  const driversOnDutyCount = useEntitiesStore((state) =>
    Object.values(state.driversById).filter(
      (driver) =>
        driver.tenantId === currentTenantId &&
        !driver.deletedAt &&
        ['on-duty', 'AVAILABLE', 'ON_JOB'].includes(driver.status),
    ).length,
  );

  if (!currentUser || !privilegedRoles.has(currentUser.role)) {
    return null;
  }

  return (
    <Card className="border border-dashed border-emerald-primary/40 bg-background/80">
      <CardHeader>
        <CardTitle className="text-sm uppercase tracking-wide text-muted">DevTools</CardTitle>
        <CardDescription>Multi-tenant state tap</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-xs font-mono">
        <div className="flex items-center justify-between">
          <span className="text-muted">tenantId</span>
          <span>{currentTenantId}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted">userId</span>
          <span>{currentUserId}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted">jobsToday</span>
          <span>{jobsTodayCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted">activeVehicles</span>
          <span>{activeVehiclesCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted">driversOnDuty</span>
          <span>{driversOnDutyCount}</span>
        </div>
      </CardContent>
    </Card>
  );
}
