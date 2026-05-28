import { useMemo, useState } from 'react';
import { FleetMap } from '../components/maps/FleetMap';
import { DevToolsPanel } from '../components/dev/DevToolsPanel';
import { useLiveFleet } from '../hooks/useLiveFleet';
import type { StatCardProps } from '../ui';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Divider,
  SectionHeader,
  StatCard,
  TableSkeleton,
} from '../ui';
import {
  useEntitiesStore,
} from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useCan, useFeature } from '../hooks/access';
import { formatCurrency } from '../lib/formatters';

export function DashboardPage() {
  const currentTenantId = useAuthStore((state) => state.currentTenantId);
  const jobsById = useEntitiesStore((state) => state.jobsById);
  const stopRequestsById = useEntitiesStore((state) => state.stopRequestsById);
  const driversById = useEntitiesStore((state) => state.driversById);
  const vehiclesById = useEntitiesStore((state) => state.vehiclesById);
  const chitSheetsById = useEntitiesStore((state) => state.chitSheetsById);
  const incidentsById = useEntitiesStore((state) => state.incidentsById);
  const assignJobDriver = useEntitiesStore((state) => state.assignJobDriver);
  const updateJobSchedule = useEntitiesStore((state) => state.updateJobSchedule);
  const approveStopRequest = useEntitiesStore((state) => state.approveStopRequest);
  const tenantJobs = useMemo(
    () =>
      Object.values(jobsById)
        .filter((job) => job.tenantId === currentTenantId && !job.deletedAt)
        .map((job) => ({
          ...job,
          stops: job.stopRequestIds
            .map((stopId) => stopRequestsById[stopId])
            .filter(Boolean)
            .map((stop) => ({ ...stop })),
        })),
    [currentTenantId, jobsById, stopRequestsById],
  );
  const tenantDrivers = useMemo(
    () => Object.values(driversById).filter((driver) => driver.tenantId === currentTenantId && !driver.deletedAt),
    [currentTenantId, driversById],
  );
  const tenantVehicles = useMemo(
    () => Object.values(vehiclesById).filter((vehicle) => vehicle.tenantId === currentTenantId && !vehicle.deletedAt),
    [currentTenantId, vehiclesById],
  );
  const tenantScopedChits = useMemo(
    () => Object.values(chitSheetsById).filter((chit) => chit.tenantId === currentTenantId && !chit.deletedAt),
    [chitSheetsById, currentTenantId],
  );
  const tenantScopedIncidents = useMemo(
    () =>
      Object.values(incidentsById).filter(
        (incident) => incident.tenantId === currentTenantId && !incident.deletedAt,
      ),
    [currentTenantId, incidentsById],
  );
  const jobsToday = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return tenantJobs.filter((job) => job.departureTime.slice(0, 10) === today);
  }, [tenantJobs]);
  const activeVehicles = useMemo(
    () =>
      tenantVehicles.filter((vehicle) =>
        ['available', 'en-route', 'AVAILABLE', 'ON_JOB'].includes(vehicle.status),
      ),
    [tenantVehicles],
  );
  const driversOnDuty = useMemo(
    () => tenantDrivers.filter((driver) => ['on-duty', 'AVAILABLE', 'ON_JOB'].includes(driver.status)),
    [tenantDrivers],
  );
  const targetJob = jobsToday[0];
  const alternateDriver = tenantDrivers.find((driver) => driver.id !== targetJob?.driverId);
  const targetStop = targetJob?.stops.find((stop) => stop.status === 'pending');
  const canAssign = useCan('ops.dispatch.assign');
  const canSchedule = useCan('ops.schedule.update');
  const canApproveStop = useCan('ops.stop.approve');
  const canViewFleetMap = useCan('ops.vehicle.read');
  const showLiveTracking = useFeature('ff_live_tracking');
  const showDigitalChits = useFeature('ff_digital_chitsheet');
  const showIncidentModule = useFeature('ff_incident_module');
  const showProfitabilityKpi = useFeature('ff_profitability_kpi');
  const liveFleet = useLiveFleet(tenantJobs);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const activeSelectedVehicleId = useMemo(() => {
    if (liveFleet.some((vehicle) => vehicle.vehicleId === selectedVehicleId)) return selectedVehicleId;
    return liveFleet.find((vehicle) => vehicle.isMoving)?.vehicleId ?? liveFleet[0]?.vehicleId ?? null;
  }, [liveFleet, selectedVehicleId]);

  const stats = useMemo(() => {
    const totalJobs = jobsToday.length;
    const delayed = jobsToday.filter((job) => ['exception', 'cancelled'].includes(job.status)).length;
    const onTimeRate = totalJobs === 0 ? 0 : Math.max(0, Math.round(((totalJobs - delayed) / totalJobs) * 1000) / 10);
    const docCount = tenantScopedChits.length;
    const incidentCount = tenantScopedIncidents.length;
    const issueStatuses = new Set([
      'maintenance',
      'compliance-hold',
      'incident',
      'MAINTENANCE',
      'BLOCKED_COMPLIANCE',
      'ACCIDENT',
    ]);
    const issues = tenantVehicles.filter((vehicle) => issueStatuses.has(vehicle.status)).length;
    const monthKey = new Date().toISOString().slice(0, 7);
    const revenue = tenantJobs
      .filter((job) => job.departureTime.slice(0, 7) === monthKey)
      .reduce((acc, job) => acc + job.revenueValue, 0);
    return {
      totalJobs,
      delayed,
      onTimeRate,
      docCount,
      incidentCount,
      issues,
      revenue,
    };
  }, [jobsToday, tenantScopedChits, tenantScopedIncidents, tenantVehicles, tenantJobs]);

  const statBlocks: StatCardProps[] = [
    {
      label: 'Missions Today',
      value: stats.totalJobs.toString(),
      delta: {
        value: stats.delayed > 0 ? `${stats.delayed} delayed` : 'All clear',
        trend: stats.delayed > 0 ? 'down' : 'up',
        label: 'live view',
      },
    },
    {
      label: 'On-Time Rate',
      value: `${stats.onTimeRate.toFixed(1)}%`,
      delta: {
        value: stats.delayed > 0 ? `${stats.delayed} disruptions` : '+steady',
        trend: stats.delayed > 0 ? 'down' : 'up',
      },
    },
    {
      label: 'Drivers Active',
      value: driversOnDuty.length.toString(),
      subLabel: `${tenantVehicles.length} vehicles scoped`,
    },
  ];

  if (showDigitalChits) {
    statBlocks.push({
      label: 'Docs Pending',
      value: stats.docCount.toString(),
      delta: {
        value: stats.docCount ? `${stats.docCount} checklists` : 'Up to date',
        trend: stats.docCount > 2 ? 'down' : 'up',
        label: 'ops review',
      },
    });
  }

  if (showProfitabilityKpi) {
    statBlocks.push({
      label: 'Revenue (MTD)',
      value: formatCurrency(stats.revenue),
      delta: {
        value: stats.totalJobs ? `Avg ${formatCurrency(Math.round(stats.revenue / stats.totalJobs))}` : 'RM0',
        trend: stats.revenue > 0 ? 'up' : 'down',
      },
    });
  }

  if (showIncidentModule) {
    statBlocks.push({
      label: 'Incidents + Issues',
      value: (stats.incidentCount + stats.issues).toString(),
      delta: {
        value: `${stats.issues} fleet`,
        trend: stats.issues > 0 ? 'down' : 'up',
        label: 'watchlist',
      },
    });
  }

  const priorityJobs = jobsToday.filter((job) => job.priority === 'high');
  const coldChainLoads = jobsToday.filter((job) => job.serviceType === 'cross-border').length;
  const atRiskRoutes = jobsToday.filter((job) => ['exception', 'cancelled'].includes(job.status)).length;
  const selectedFleetVehicle = liveFleet.find((vehicle) => vehicle.vehicleId === activeSelectedVehicleId) ?? null;

  return (
    <div className="space-y-8">
      <SectionHeader
        title="SAS Travel Operations Dashboard"
        subtitle="Johor dispatch, document collection, billing readiness, and live fleet visibility in one view."
        actions={<Button>Export Snapshot</Button>}
      />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {statBlocks.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mission Readiness</CardTitle>
            <CardDescription>Derived straight from seed data / selectors.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between rounded-2xl border border-border px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-text">Priority Jobs</p>
                <p className="text-sm text-muted">High-touch runs today.</p>
              </div>
              <Button variant="secondary" size="sm">
                View queue ({priorityJobs.length})
              </Button>
            </div>
            <Divider className="my-2" />
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-3xl font-semibold text-text">{jobsToday.length}</p>
                <p className="text-sm text-muted">Scheduled departures</p>
              </div>
              <div>
                <p className="text-3xl font-semibold text-text">{coldChainLoads}</p>
                <p className="text-sm text-muted">Cross-border loads</p>
              </div>
              <div>
                <p className="text-3xl font-semibold text-text">{atRiskRoutes}</p>
                <p className="text-sm text-muted">At-risk routes</p>
              </div>
              <div className="sm:col-span-3 flex items-center justify-between rounded-2xl bg-background/80 px-4 py-3">
                <span className="text-sm text-muted">Active vehicles engaged</span>
                <span className="text-2xl font-semibold text-text">{activeVehicles.length}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {canAssign && targetJob && alternateDriver && (
                <Button
                  size="sm"
                  onClick={() => assignJobDriver(targetJob.id, alternateDriver.id, targetJob.vehicleId)}
                >
                  Assign Driver
                </Button>
              )}
              {canSchedule && targetJob && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const newDeparture = new Date(targetJob.departureTime);
                    newDeparture.setMinutes(newDeparture.getMinutes() + 5);
                    updateJobSchedule(targetJob.id, newDeparture.toISOString(), targetJob.arrivalWindow);
                  }}
                >
                  Change Schedule (+5m)
                </Button>
              )}
              {canApproveStop && targetJob && targetStop && (
                <Button size="sm" variant="ghost" onClick={() => approveStopRequest(targetJob.id, targetStop.id)}>
                  Approve Stop
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Live Fleet Monitor</CardTitle>
            <CardDescription>
              Dispatcher-grade map prototype driven by existing jobs, vehicles, and stop data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {showLiveTracking && canViewFleetMap ? (
              <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
                <FleetMap
                  positions={liveFleet}
                  selectedVehicleId={activeSelectedVehicleId}
                  onVehicleSelect={setSelectedVehicleId}
                  className="min-h-[420px]"
                />
                <div className="space-y-3">
                  <div className="rounded-3xl border border-border bg-background/80 p-4">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-muted">
                      Network Health
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-2xl bg-surface px-3 py-3">
                        <p className="text-muted">Visible</p>
                        <p className="text-xl font-semibold text-text">{liveFleet.length}</p>
                      </div>
                      <div className="rounded-2xl bg-surface px-3 py-3">
                        <p className="text-muted">Moving</p>
                        <p className="text-xl font-semibold text-text">
                          {liveFleet.filter((vehicle) => vehicle.isMoving).length}
                        </p>
                      </div>
                    </div>
                    {selectedFleetVehicle ? (
                      <div className="mt-4 rounded-2xl bg-slate-950 px-4 py-4 text-white">
                        <p className="text-xs uppercase tracking-[0.22em] text-white/55">
                          Tracking Focus
                        </p>
                        <p className="mt-2 text-lg font-semibold">
                          {selectedFleetVehicle.reference}
                        </p>
                        <p className="text-sm text-white/70">
                          {selectedFleetVehicle.serviceType.replace('-', ' ')} • ETA{' '}
                          {selectedFleetVehicle.etaMinutes}m
                        </p>
                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span className="text-white/60">Speed</span>
                          <span>{selectedFleetVehicle.speedKph} km/h</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-sm">
                          <span className="text-white/60">State</span>
                          <span>{selectedFleetVehicle.status}</span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    {liveFleet.map((vehicle) => {
                      const isSelected = vehicle.vehicleId === activeSelectedVehicleId;
                      return (
                        <button
                          key={vehicle.vehicleId}
                          type="button"
                          onClick={() => setSelectedVehicleId(vehicle.vehicleId)}
                          className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                            isSelected
                              ? 'border-emerald-primary bg-emerald-primary/10 shadow-inner'
                              : 'border-border bg-background/70 hover:border-emerald-primary/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-text">{vehicle.reference}</p>
                              <p className="text-xs text-muted">
                                {vehicle.serviceType.replace('-', ' ')} • {vehicle.speedKph} km/h
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-wide ${
                                vehicle.isMoving
                                  ? 'bg-emerald-primary/15 text-emerald-hover'
                                  : 'bg-slate-900/8 text-muted'
                              }`}
                            >
                              {vehicle.isMoving ? 'Moving' : 'Queued'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <TableSkeleton
                columns={[
                  { label: 'Job' },
                  { label: 'Origin' },
                  { label: 'Destination' },
                  { label: 'Driver' },
                  { label: 'Status' },
                ]}
              />
            )}
          </CardContent>
        </Card>
      </div>
      <DevToolsPanel />
    </div>
  );
}
