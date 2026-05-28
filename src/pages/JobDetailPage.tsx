import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { JobsSidebar } from '../components/jobs/JobsSidebar';
import { FleetMap } from '../components/maps/FleetMap';
import { useLiveFleet } from '../hooks/useLiveFleet';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Divider,
  SectionHeader,
} from '../ui';
import {
  useEntitiesStore,
  useTenantDrivers,
  useTenantVehicles,
  useJobById,
  useTenantIncidents,
} from '../stores/entitiesStore';
import { useCan, useFeature } from '../hooks/access';

const statusSteps: Array<{ id: string; label: string }> = [
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'pre-trip', label: 'Pre-Trip' },
  { id: 'enroute', label: 'En Route' },
  { id: 'arrived', label: 'Arrived' },
  { id: 'completed', label: 'Completed' },
];

export function JobDetailPage() {
  const { jobId } = useParams();
  const job = useJobById(jobId ?? '');
  const client = useEntitiesStore((state) => (job ? state.clientsById[job.clientId] : undefined));
  const vehicle = useEntitiesStore((state) => (job ? state.vehiclesById[job.vehicleId] : undefined));
  const incidents = useTenantIncidents().filter((incident) => incident.jobId === job?.id);
  const tenantDrivers = useTenantDrivers();
  const tenantVehicles = useTenantVehicles();

  const assignJobDriver = useEntitiesStore((state) => state.assignJobDriver);
  const updateJobSchedule = useEntitiesStore((state) => state.updateJobSchedule);
  const approveStopRequest = useEntitiesStore((state) => state.approveStopRequest);
  const rejectStopRequest = useEntitiesStore((state) => state.rejectStopRequest);

  const canAssign = useCan('ops.dispatch.assign');
  const canSchedule = useCan('ops.schedule.update');
  const canApproveStop = useCan('ops.stop.approve');
  const canViewFleetMap = useCan('ops.vehicle.read');
  const showLiveTracking = useFeature('ff_live_tracking');
  const stopRequestsEnabled = useFeature('ff_stop_requests');
  const liveFleet = useLiveFleet(job ? [job] : []);
  const liveVehicle = liveFleet[0];

  const [selectedDriver, setSelectedDriver] = useState(job?.driverId ?? '');
  const [selectedVehicle, setSelectedVehicle] = useState(job?.vehicleId ?? '');
  const [pickupTime, setPickupTime] = useState(job ? job.departureTime.slice(11, 16) : '');

  useEffect(() => {
    let cancelled = false;
    const nextDriver = job?.driverId ?? '';
    const nextVehicle = job?.vehicleId ?? '';
    const nextPickupTime = job ? job.departureTime.slice(11, 16) : '';

    queueMicrotask(() => {
      if (cancelled) return;
      setSelectedDriver(nextDriver);
      setSelectedVehicle(nextVehicle);
      setPickupTime(nextPickupTime);
    });

    return () => {
      cancelled = true;
    };
  }, [job]);

  const currentStatusIndex = useMemo(() => statusSteps.findIndex((step) => step.id === job?.status), [job?.status]);

  if (!job) {
    return (
      <div className="flex flex-col gap-6 lg:flex-row">
        <JobsSidebar />
        <Card className="flex-1">
          <CardHeader>
            <CardTitle>No job found</CardTitle>
            <CardDescription>The selected job is unavailable or belongs to another tenant.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const routeStops = job.stops;
  const canManageStops = stopRequestsEnabled && canApproveStop;
  const canViewLiveTracking = showLiveTracking && canViewFleetMap;
  const driver = tenantDrivers.find((item) => item.id === job.driverId);

  const handleAssign = () => {
    if (!selectedDriver) return;
    assignJobDriver(job.id, selectedDriver, selectedVehicle || job.vehicleId);
  };

  const handleScheduleSave = () => {
    if (!pickupTime) return;
    const date = new Date(job.departureTime);
    const [hours, minutes] = pickupTime.split(':');
    date.setHours(Number(hours), Number(minutes), 0, 0);
    updateJobSchedule(job.id, date.toISOString(), job.arrivalWindow);
  };

  const handleStopAction = (stopId: string, action: 'approve' | 'reject') => {
    if (action === 'approve') {
      approveStopRequest(job.id, stopId);
    } else {
      rejectStopRequest(job.id, stopId);
    }
  };

  return (
    <div className="flex flex-col gap-6 xl:flex-row">
      <JobsSidebar selectedJobId={job.id} />
      <div className="flex-1 space-y-6">
        <SectionHeader
          title={job.reference}
          subtitle={`${client?.name ?? 'Client TBD'} • ${job.serviceType.replace('-', ' ')} • Priority ${
            job.priority
          }`}
          actions={<Badge variant="outline">{job.status.toUpperCase()}</Badge>}
        />
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Job Summary</CardTitle>
                <CardDescription>Core mission facts at a glance.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow label="Client" value={client?.name ?? 'TBD'} />
                <InfoRow label="Service Type" value={job.serviceType.replace('-', ' ')} />
                <InfoRow
                  label="Departure"
                  value={`${new Date(job.departureTime).toLocaleString([], { hour: '2-digit', minute: '2-digit', weekday: 'short' })}`}
                />
                <InfoRow label="Arrival Window" value={new Date(job.arrivalWindow).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} />
                <InfoRow label="Vehicle" value={vehicle ? `${vehicle.identifier} · ${vehicle.make}` : 'Unassigned'} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Assignment</CardTitle>
                <CardDescription>Manage driver and vehicle pairing.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="text-sm">
                  <span className="text-muted">Driver</span>
                  <select
                    className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2"
                    value={selectedDriver}
                    onChange={(event) => setSelectedDriver(event.target.value)}
                    disabled={!canAssign}
                  >
                    <option value="">Select driver</option>
                    {tenantDrivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="text-muted">Vehicle</span>
                  <select
                    className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2"
                    value={selectedVehicle}
                    onChange={(event) => setSelectedVehicle(event.target.value)}
                    disabled={!canAssign}
                  >
                    <option value="">Use current</option>
                    {tenantVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.identifier} · {v.make}
                      </option>
                    ))}
                  </select>
                </label>
                <Button onClick={handleAssign} disabled={!canAssign || !selectedDriver}>
                  Save Assignment
                </Button>
                <Divider />
                <label className="text-sm">
                  <span className="text-muted">Pickup Time</span>
                  <input
                    type="time"
                    className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2"
                    value={pickupTime}
                    onChange={(event) => setPickupTime(event.target.value)}
                    disabled={!canSchedule}
                  />
                </label>
                <Button variant="secondary" onClick={handleScheduleSave} disabled={!canSchedule || !pickupTime}>
                  Update Schedule
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Status Timeline</CardTitle>
                <CardDescription>Live mission progression.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {statusSteps.map((step, index) => (
                  <div key={step.id} className="flex items-center gap-3">
                    <span
                      className={`flex h-3 w-3 rounded-full ${
                        index <= currentStatusIndex ? 'bg-emerald-primary' : 'bg-border'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-text">{step.label}</p>
                      <p className="text-xs text-muted">
                        {index < currentStatusIndex
                          ? 'Completed'
                          : index === currentStatusIndex
                          ? 'In progress'
                          : 'Pending'}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Route & ETA</CardTitle>
                <CardDescription>Stops and checkpoints for this job.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {routeStops.map((stop) => (
                  <div
                    key={stop.id}
                    className="rounded-2xl border border-border px-4 py-3 text-sm"
                  >
                    <p className="font-semibold text-text">
                      {stop.sequence}. {stop.locationName}
                    </p>
                    <p className="text-xs text-muted">
                      {stop.type.toUpperCase()} • {new Date(stop.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
            {stopRequestsEnabled && (
              <Card>
                <CardHeader>
                  <CardTitle>Stop Requests</CardTitle>
                  <CardDescription>Approve or reject requested stops.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {routeStops.map((stop) => (
                    <div
                      key={`${stop.id}-actions`}
                      className="rounded-2xl border border-border px-4 py-3 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-text">{stop.locationName}</p>
                          <p className="text-xs text-muted">{stop.status.toUpperCase()}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleStopAction(stop.id, 'approve')}
                            disabled={!canManageStops}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStopAction(stop.id, 'reject')}
                            disabled={!canManageStops}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {routeStops.length === 0 && <p className="text-sm text-muted">No pending stops.</p>}
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader>
                <CardTitle>Incidents & Notes</CardTitle>
                <CardDescription>Docs and safety signals.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="text-xs uppercase text-muted">Coordinator Notes</p>
                  <p className="mt-1 text-text">{job.notes ?? 'No notes captured yet.'}</p>
                </div>
                <Divider />
                <div className="space-y-2">
                  <p className="text-xs uppercase text-muted">Incidents</p>
                  {incidents.length === 0 && <p className="text-muted">All clear.</p>}
                  {incidents.map((incident) => (
                    <div key={incident.id} className="rounded-2xl border border-border px-3 py-2">
                      <p className="font-semibold text-text">{incident.description}</p>
                      <p className="text-xs text-muted">
                        {incident.severity.toUpperCase()} • {new Date(incident.occurredAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          <div>
            <Card className="h-full min-h-[520px]">
              <CardHeader>
                <CardTitle>Map Overview</CardTitle>
                <CardDescription>
                  Live vehicle tracking prototype for the assigned mission.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {canViewLiveTracking ? (
                  <>
                    <FleetMap
                      positions={liveFleet}
                      selectedVehicleId={job.vehicleId}
                      highlightJobId={job.id}
                      className="min-h-[480px]"
                    />
                    {liveVehicle ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-2xl bg-slate-950 px-4 py-4 text-white">
                          <p className="text-xs uppercase tracking-[0.22em] text-white/55">
                            Vehicle Feed
                          </p>
                          <p className="mt-2 text-lg font-semibold">{vehicle?.identifier ?? job.vehicleId}</p>
                          <p className="text-sm text-white/70">
                            {liveVehicle.speedKph} km/h • heading {Math.round(liveVehicle.heading)}°
                          </p>
                          <p className="mt-3 text-xs text-white/60">
                            Updated every 1.5s using the job route and stop sequence.
                          </p>
                        </div>
                        <div className="rounded-2xl border border-border bg-background/80 px-4 py-4">
                          <p className="text-xs uppercase tracking-[0.22em] text-muted">
                            Dispatch Snapshot
                          </p>
                          <div className="mt-3 space-y-2 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="text-muted">Driver</span>
                              <span className="font-semibold text-text">{driver?.name ?? job.driverId}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-muted">Journey ETA</span>
                              <span className="font-semibold text-text">{liveVehicle.etaMinutes} min</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-muted">Priority</span>
                              <span className="font-semibold text-text">{job.priority}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-muted">Live State</span>
                              <span className="font-semibold text-text">
                                {liveVehicle.isMoving ? 'Vehicle moving' : 'Awaiting rollout'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="flex h-[480px] w-full items-center justify-center rounded-3xl border border-dashed border-border bg-muted/10 px-8 text-center text-muted">
                    Live tracking is only visible when the tenant has it enabled and your role can
                    view fleet data.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-semibold text-text">{value}</span>
    </div>
  );
}
