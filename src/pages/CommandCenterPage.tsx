import { useMemo, useState } from 'react';
import { FleetMap } from '../components/maps/FleetMap';
import { useLiveFleet } from '../hooks/useLiveFleet';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';
import { useTenantDrivers, useTenantJobs, useTenantVehicles } from '../stores/entitiesStore';

export function CommandCenterPage() {
  const jobs = useTenantJobs();
  const drivers = useTenantDrivers();
  const vehicles = useTenantVehicles();
  const liveFleet = useLiveFleet(jobs);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const activeSelectedVehicleId = useMemo(() => {
    if (liveFleet.some((vehicle) => vehicle.vehicleId === selectedVehicleId)) return selectedVehicleId;
    return liveFleet.find((vehicle) => vehicle.isMoving)?.vehicleId ?? liveFleet[0]?.vehicleId ?? null;
  }, [liveFleet, selectedVehicleId]);

  const selectedVehicle = liveFleet.find((vehicle) => vehicle.vehicleId === activeSelectedVehicleId) ?? null;
  const selectedJob = jobs.find((job) => job.id === selectedVehicle?.jobId);
  const selectedDriver = drivers.find((driver) => driver.id === selectedVehicle?.driverId);
  const selectedAsset = vehicles.find((vehicle) => vehicle.id === selectedVehicle?.vehicleId);
  const liveSummary = useMemo(
    () => ({
      visible: liveFleet.length,
      moving: liveFleet.filter((vehicle) => vehicle.isMoving).length,
      highPriority: liveFleet.filter((vehicle) => vehicle.priority === 'high').length,
    }),
    [liveFleet],
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Command Center / Live Map"
        subtitle="Malaysia fleet view centered around Johor, Senai, Johor Bahru, Pasir Gudang, and Tanjung Pelepas."
        actions={<Badge variant="success">{liveSummary.moving} moving live</Badge>}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Fleet Journey Sharing View</CardTitle>
            <CardDescription>
              MVP-ready live simulation. The map instance stays mounted while vehicle positions update.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FleetMap
              positions={liveFleet}
              selectedVehicleId={activeSelectedVehicleId}
              onVehicleSelect={setSelectedVehicleId}
              className="min-h-[640px]"
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="bg-slate-950 text-white">
            <CardHeader>
              <CardTitle className="text-white">Live Dispatch Snapshot</CardTitle>
              <CardDescription className="text-white/60">
                Tenant-scoped fleet movement for operations users.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3 text-center">
              <Metric label="Visible" value={liveSummary.visible} />
              <Metric label="Moving" value={liveSummary.moving} />
              <Metric label="Priority" value={liveSummary.highPriority} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tracking Focus</CardTitle>
              <CardDescription>Click a vehicle marker or list row to focus the map.</CardDescription>
            </CardHeader>
            <CardContent>
              {selectedVehicle ? (
                <div className="space-y-4">
                  <div className="rounded-3xl border border-emerald-primary/25 bg-emerald-primary/5 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                      {selectedVehicle.reference}
                    </p>
                    <p className="mt-2 text-xl font-semibold text-text">
                      {selectedJob?.stops[0]?.locationName ?? 'Origin'} to{' '}
                      {selectedJob?.stops.at(-1)?.locationName ?? 'Destination'}
                    </p>
                    <p className="mt-2 text-sm text-muted">
                      {selectedVehicle.serviceType.replace('-', ' ')} / ETA {selectedVehicle.etaMinutes} min
                    </p>
                  </div>
                  <InfoRow label="Driver" value={selectedDriver?.name ?? selectedVehicle.driverId} />
                  <InfoRow label="Vehicle" value={selectedAsset?.identifier ?? selectedVehicle.vehicleId} />
                  <InfoRow label="Speed" value={`${selectedVehicle.speedKph} km/h`} />
                  <InfoRow label="Status" value={selectedVehicle.status} />
                </div>
              ) : (
                <p className="text-sm text-muted">No live fleet positions available for this tenant.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Moving Fleet</CardTitle>
              <CardDescription>Stable vehicle keys keep rows and markers from remounting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {liveFleet.map((vehicle) => (
                <button
                  key={vehicle.vehicleId}
                  type="button"
                  onClick={() => setSelectedVehicleId(vehicle.vehicleId)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                    vehicle.vehicleId === activeSelectedVehicleId
                      ? 'border-emerald-primary bg-emerald-primary/10'
                      : 'border-border bg-background/70 hover:border-emerald-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-text">{vehicle.reference}</p>
                      <p className="text-xs text-muted">
                        {vehicle.label} / {vehicle.etaMinutes} min ETA
                      </p>
                    </div>
                    <Badge variant={vehicle.isMoving ? 'success' : 'outline'}>
                      {vehicle.isMoving ? 'Moving' : 'Queued'}
                    </Badge>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white/10 px-3 py-4">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-[0.65rem] uppercase tracking-[0.2em] text-white/55">{label}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-background/70 px-4 py-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-semibold text-text">{value}</span>
    </div>
  );
}
