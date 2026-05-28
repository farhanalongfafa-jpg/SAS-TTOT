import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SectionHeader,
} from '../ui';
import { DataTable, type DataTableColumn } from '../ui/crud/DataTable';
import { EntityDrawer } from '../ui/crud/EntityDrawer';
import { ConfirmDialog } from '../ui/crud/ConfirmDialog';
import { DateInput, NumberInput, SelectField, TextInput } from '../ui/crud/FormFields';
import { useTenantVehicles, useEntitiesStore } from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useCan } from '../hooks/access';
import type {
  AutopassStatus,
  PortPass,
  Vehicle,
  VehicleOperationalStatus,
  VehicleType,
} from '../types';
import { createEntityId } from '../lib/crud';
import { isComplianceOk } from '../lib/vehicle';
import { isNumber, required } from '../lib/validators';

const VEHICLE_STATUS_OPTIONS: Array<{ value: VehicleOperationalStatus; label: string }> = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'ON_JOB', label: 'On Job / En Route' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'ACCIDENT', label: 'Accident' },
  { value: 'BLOCKED_COMPLIANCE', label: 'Blocked – Compliance' },
];

const VEHICLE_TYPE_OPTIONS: Array<{ value: VehicleType; label: string }> = [
  { value: 'VELLFIRE', label: 'Vellfire' },
  { value: 'STAREX', label: 'Starex' },
  { value: 'VAN', label: 'Van' },
  { value: 'BUS', label: 'Bus' },
  { value: 'OTHER', label: 'Other' },
];

const AUTOPASS_OPTIONS: Array<{ value: AutopassStatus; label: string }> = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'UNKNOWN', label: 'Unknown' },
];

const STATUS_DISPLAY_MAP: Record<string, string> = {
  available: 'Available',
  AVAILABLE: 'Available',
  'en-route': 'En Route',
  ON_JOB: 'On Job',
  maintenance: 'Maintenance',
  MAINTENANCE: 'Maintenance',
  incident: 'Incident',
  ACCIDENT: 'Accident',
  'compliance-hold': 'Compliance Hold',
  BLOCKED_COMPLIANCE: 'Compliance Blocked',
};

const statusBadgeVariant = (status: string): 'success' | 'warning' | 'danger' | 'outline' => {
  if (['AVAILABLE', 'available'].includes(status)) return 'success';
  if (['ON_JOB', 'en-route'].includes(status)) return 'outline';
  if (['MAINTENANCE', 'maintenance'].includes(status)) return 'warning';
  if (['ACCIDENT', 'incident'].includes(status)) return 'danger';
  if (['BLOCKED_COMPLIANCE', 'compliance-hold'].includes(status)) return 'danger';
  return 'outline';
};

interface PortPassFormState {
  id: string;
  portName: string;
  expiry: string;
}

interface VehicleFormState {
  identifier: string;
  vehicleType: VehicleType;
  status: VehicleOperationalStatus;
  make: string;
  model: string;
  capacity: number | '';
  odometerKm: number | '';
  fuelLevelPct: number | '';
  tngCardId: string;
  tngExpiry: string;
  sgAutopass: AutopassStatus;
  portPasses: PortPassFormState[];
}

type VehicleFormErrors = Partial<Record<keyof VehicleFormState, string | null>> & {
  portPasses?: string | null;
};

const defaultFormState: VehicleFormState = {
  identifier: '',
  vehicleType: 'VAN',
  status: 'AVAILABLE',
  make: '',
  model: '',
  capacity: '',
  odometerKm: '',
  fuelLevelPct: '',
  tngCardId: '',
  tngExpiry: '',
  sgAutopass: 'UNKNOWN',
  portPasses: [],
};

const toFormState = (vehicle: Vehicle): VehicleFormState => ({
  identifier: vehicle.identifier,
  vehicleType: vehicle.vehicleType ?? 'OTHER',
  status: mapStatusToNewSchema(vehicle.status),
  make: vehicle.make ?? '',
  model: vehicle.model ?? '',
  capacity: vehicle.capacity ?? '',
  odometerKm: vehicle.odometerKm ?? '',
  fuelLevelPct: vehicle.fuelLevelPct ?? '',
  tngCardId: vehicle.compliance?.tngCardId ?? '',
  tngExpiry: vehicle.compliance?.tngExpiry ?? '',
  sgAutopass: vehicle.compliance?.sgAutopass ?? 'UNKNOWN',
  portPasses:
    vehicle.compliance?.portPasses?.map((pass) => ({
      id: pass.id,
      portName: pass.portName,
      expiry: pass.expiry ?? '',
    })) ?? [],
});

function mapStatusToNewSchema(status: VehicleOperationalStatus): VehicleOperationalStatus {
  if (status === 'available') return 'AVAILABLE';
  if (status === 'en-route') return 'ON_JOB';
  if (status === 'maintenance') return 'MAINTENANCE';
  if (status === 'incident') return 'ACCIDENT';
  if (status === 'compliance-hold') return 'BLOCKED_COMPLIANCE';
  return status;
}

const formatDateTime = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' });
};

const complianceBadgeVariant = (ok: boolean): 'success' | 'danger' => (ok ? 'success' : 'danger');

export function VehiclesPage() {
  const tenantVehicles = useTenantVehicles();
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const currentUserRole = useEntitiesStore((state) => state.usersById[currentUserId]?.role);
  const createVehicle = useEntitiesStore((state) => state.createVehicle);
  const updateVehicle = useEntitiesStore((state) => state.updateVehicle);
  const deleteVehicle = useEntitiesStore((state) => state.deleteVehicle);
  const canWrite = useCan('ops.vehicle.write');
  const complianceEditable = canWrite && (currentUserRole === 'CEO' || currentUserRole === 'Admin');
  const canDelete = currentUserRole === 'CEO';

  const vehicles = useMemo(
    () => tenantVehicles.slice().sort((a, b) => a.identifier.localeCompare(b.identifier)),
    [tenantVehicles],
  );

  const searchableText = (vehicle: Vehicle) =>
    [vehicle.identifier, vehicle.vehicleType, vehicle.make, vehicle.model].join(' ');

  const columns: DataTableColumn<Vehicle>[] = [
    {
      key: 'plate',
      header: 'Plate No',
      cell: (vehicle) => (
        <div className="space-y-1">
          <p className="font-semibold text-text">{vehicle.identifier}</p>
          <p className="text-xs text-muted">
            {vehicle.make} · {vehicle.model}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      cell: (vehicle) => (
        <span className="text-sm text-text">{vehicle.vehicleType ?? vehicle.model ?? '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (vehicle) => (
        <Badge variant={statusBadgeVariant(vehicle.status)} className="text-[0.65rem]">
          {STATUS_DISPLAY_MAP[vehicle.status] ?? vehicle.status}
        </Badge>
      ),
    },
    {
      key: 'compliance',
      header: 'Compliance',
      cell: (vehicle) => {
        const ok = isComplianceOk(vehicle);
        return (
          <Badge variant={complianceBadgeVariant(ok)} className="text-[0.65rem]">
            {ok ? 'OK' : 'Needs attention'}
          </Badge>
        );
      },
    },
    {
      key: 'updated',
      header: 'Last Update',
      cell: (vehicle) => (
        <span className="text-xs text-muted">{vehicle.updatedAt ? formatDateTime(vehicle.updatedAt) : '—'}</span>
      ),
    },
  ];

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [formState, setFormState] = useState<VehicleFormState>(defaultFormState);
  const [formErrors, setFormErrors] = useState<VehicleFormErrors>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const editingVehicle = editingVehicleId ? vehicles.find((vehicle) => vehicle.id === editingVehicleId) : null;

  const openForCreate = () => {
    setEditingVehicleId(null);
    setFormState(defaultFormState);
    setFormErrors({});
    setDrawerOpen(true);
  };

  const openForEdit = (vehicle: Vehicle) => {
    setEditingVehicleId(vehicle.id);
    setFormState(toFormState(vehicle));
    setFormErrors({});
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingVehicleId(null);
    setFormState(defaultFormState);
    setFormErrors({});
  };

  const handleRowClick = (vehicle: Vehicle) => {
    openForEdit(vehicle);
  };

  const handleSave = () => {
    if (!canWrite) return;
    if (!validateForm()) return;
    const payload = buildPayload();
    if (editingVehicleId) {
      updateVehicle(editingVehicleId, payload);
    } else {
      createVehicle({
        tenantId,
        identifier: payload.identifier ?? createEntityId('vehicle'),
        make: payload.make ?? 'Unassigned',
        model: payload.model ?? payload.vehicleType ?? 'OTHER',
        capacity: payload.capacity ?? 0,
        compliance: payload.compliance ?? { sgAutopass: 'UNKNOWN', portPasses: [] },
        vehicleType: payload.vehicleType ?? 'OTHER',
        status: payload.status ?? 'AVAILABLE',
        odometerKm: payload.odometerKm,
        fuelLevelPct: payload.fuelLevelPct,
      });
    }
    closeDrawer();
  };

  const buildPayload = (): Partial<Omit<Vehicle, 'id'>> => {
    const compliance = {
      tngCardId: formState.tngCardId || undefined,
      tngExpiry: formState.tngExpiry || undefined,
      sgAutopass: formState.sgAutopass,
      portPasses: formState.portPasses.map<PortPass>((pass) => ({
        id: pass.id,
        portName: pass.portName,
        expiry: pass.expiry || undefined,
      })),
    };

    return {
      identifier: formState.identifier,
      vehicleType: formState.vehicleType,
      status: formState.status,
      make: formState.make || undefined,
      model: formState.model || undefined,
      capacity: formState.capacity === '' ? undefined : Number(formState.capacity),
      odometerKm: formState.odometerKm === '' ? undefined : Number(formState.odometerKm),
      fuelLevelPct: formState.fuelLevelPct === '' ? undefined : Number(formState.fuelLevelPct),
      compliance,
    };
  };

  const validateForm = () => {
    const errors: VehicleFormErrors = {
      identifier: required('Plate No')(formState.identifier),
      vehicleType: required('Type')(formState.vehicleType),
      status: required('Status')(formState.status),
      odometerKm: isNumber('Odometer')(formState.odometerKm),
      fuelLevelPct: isNumber('Fuel level')(formState.fuelLevelPct),
    };

    if (formState.fuelLevelPct !== '' && (Number(formState.fuelLevelPct) < 0 || Number(formState.fuelLevelPct) > 100)) {
      errors.fuelLevelPct = 'Fuel level must be between 0 and 100';
    }

    const invalidPass = formState.portPasses.find((pass) => !pass.portName.trim());
    if (invalidPass) {
      errors.portPasses = 'Port name is required for each pass';
    }

    setFormErrors(errors);
    return Object.values(errors).every((value) => !value);
  };

  const handleAddPortPass = () => {
    if (!complianceEditable) return;
    setFormState((prev) => ({
      ...prev,
      portPasses: [
        ...prev.portPasses,
        { id: createEntityId('portpass'), portName: '', expiry: '' },
      ],
    }));
  };

  const handleRemovePortPass = (id: string) => {
    if (!complianceEditable) return;
    setFormState((prev) => ({
      ...prev,
      portPasses: prev.portPasses.filter((pass) => pass.id !== id),
    }));
  };

  const requestDelete = (vehicleId: string) => {
    if (!canDelete) return;
    setConfirmDeleteId(vehicleId);
  };

  const confirmDeleteVehicle = () => {
    if (!confirmDeleteId) return;
    deleteVehicle(confirmDeleteId);
    if (editingVehicleId === confirmDeleteId) {
      closeDrawer();
    }
    setConfirmDeleteId(null);
  };

  const compliancePreviewVehicle: Vehicle = editingVehicle
    ? {
        ...editingVehicle,
        status: formState.status,
        compliance: {
          tngCardId: formState.tngCardId || undefined,
          tngExpiry: formState.tngExpiry || undefined,
          sgAutopass: formState.sgAutopass,
          portPasses: formState.portPasses.map((pass) => ({
            id: pass.id,
            portName: pass.portName,
            expiry: pass.expiry || undefined,
          })),
        },
      }
    : {
        id: 'vehicle-temp',
        tenantId,
        identifier: formState.identifier || 'NEW-VEH',
        make: formState.make || 'Unassigned',
        model: formState.model || formState.vehicleType,
        vehicleType: formState.vehicleType,
        capacity: formState.capacity === '' ? 0 : Number(formState.capacity),
        status: formState.status,
        compliance: {
          tngCardId: formState.tngCardId || undefined,
          tngExpiry: formState.tngExpiry || undefined,
          sgAutopass: formState.sgAutopass,
          portPasses: formState.portPasses.map((pass) => ({
            id: pass.id,
            portName: pass.portName,
            expiry: pass.expiry || undefined,
          })),
        },
      };

  const complianceOk = isComplianceOk(compliancePreviewVehicle);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Vehicles"
        subtitle="Multi-tenant fleet data with compliance highlights."
        actions={canWrite ? <Button onClick={openForCreate}>Create Vehicle</Button> : undefined}
      />
      <Card>
        <CardHeader>
          <CardTitle>Fleet Register</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            rows={vehicles}
            getRowId={(vehicle) => vehicle.id}
            onRowClick={handleRowClick}
            searchableText={searchableText}
            renderActions={
              canWrite
                ? (vehicle) => (
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          openForEdit(vehicle);
                        }}
                      >
                        Edit
                      </Button>
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            requestDelete(vehicle.id);
                          }}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
            emptyState="No vehicles found for this tenant."
          />
        </CardContent>
      </Card>

      <EntityDrawer
        open={drawerOpen}
        title={editingVehicleId ? 'Edit Vehicle' : 'Create Vehicle'}
        subtitle={
          <div className="flex items-center gap-3">
            <Badge variant={complianceBadgeVariant(complianceOk)} className="text-[0.65rem]">
              {complianceOk ? 'Compliance OK' : 'Needs attention'}
            </Badge>
            {editingVehicle?.updatedAt && (
              <span className="text-xs text-muted">Updated {formatDateTime(editingVehicle.updatedAt)}</span>
            )}
          </div>
        }
        onClose={closeDrawer}
        onSave={canWrite ? handleSave : undefined}
        saveLabel={editingVehicleId ? 'Save Changes' : 'Create Vehicle'}
        onDelete={editingVehicleId && canDelete ? () => requestDelete(editingVehicleId) : undefined}
        deleteLabel="Delete Vehicle"
        disableSave={!canWrite}
      >
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-background/60 p-4">
            <p className="text-sm font-semibold text-text">Vehicle Details</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextInput
                label="Plate No"
                value={formState.identifier}
                onChange={(value) => setFormState((prev) => ({ ...prev, identifier: value }))}
                required
                error={formErrors.identifier ?? null}
                placeholder="e.g. SAS-VEH-001"
                disabled={!canWrite}
              />
              <SelectField
                label="Vehicle Type"
                value={formState.vehicleType}
                onChange={(value) => setFormState((prev) => ({ ...prev, vehicleType: value as VehicleType }))}
                options={VEHICLE_TYPE_OPTIONS}
                required
                error={formErrors.vehicleType ?? null}
                disabled={!canWrite}
              />
              <SelectField
                label="Status"
                value={formState.status}
                onChange={(value) =>
                  setFormState((prev) => ({ ...prev, status: value as VehicleOperationalStatus }))
                }
                options={VEHICLE_STATUS_OPTIONS}
                required
                error={formErrors.status ?? null}
                disabled={!canWrite}
              />
              <TextInput
                label="Make"
                value={formState.make}
                onChange={(value) => setFormState((prev) => ({ ...prev, make: value }))}
                placeholder="e.g. Mercedes"
                disabled={!canWrite}
              />
              <TextInput
                label="Model"
                value={formState.model}
                onChange={(value) => setFormState((prev) => ({ ...prev, model: value }))}
                placeholder="e.g. Vito"
                disabled={!canWrite}
              />
              <NumberInput
                label="Capacity"
                value={formState.capacity}
                onChange={(value) => setFormState((prev) => ({ ...prev, capacity: value }))}
                helperText="Optional seating / load capacity."
                error={formErrors.capacity ?? null}
                disabled={!canWrite}
              />
              <NumberInput
                label="Odometer (km)"
                value={formState.odometerKm}
                onChange={(value) => setFormState((prev) => ({ ...prev, odometerKm: value }))}
                error={formErrors.odometerKm ?? null}
                disabled={!canWrite}
              />
              <NumberInput
                label="Fuel Level (%)"
                value={formState.fuelLevelPct}
                onChange={(value) => setFormState((prev) => ({ ...prev, fuelLevelPct: value }))}
                helperText="0 - 100"
                error={formErrors.fuelLevelPct ?? null}
                min={0}
                max={100}
                disabled={!canWrite}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-primary/40 bg-emerald-primary/5 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-text">Compliance & Port Passes</p>
                <p className="text-xs text-muted">Keep documents updated to avoid auto-blocks.</p>
              </div>
              {!complianceEditable && <Badge variant="outline">Read-only</Badge>}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextInput
                label="TnG Card ID"
                value={formState.tngCardId}
                onChange={(value) => setFormState((prev) => ({ ...prev, tngCardId: value }))}
                disabled={!complianceEditable}
              />
              <DateInput
                label="TnG Expiry"
                value={formState.tngExpiry}
                onChange={(value) => setFormState((prev) => ({ ...prev, tngExpiry: value }))}
                disabled={!complianceEditable}
              />
              <SelectField
                label="SG Autopass"
                value={formState.sgAutopass}
                onChange={(value) => setFormState((prev) => ({ ...prev, sgAutopass: value as AutopassStatus }))}
                options={AUTOPASS_OPTIONS}
                disabled={!complianceEditable}
              />
            </div>
            <div className="mt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Port Passes</p>
              {formState.portPasses.length === 0 && <p className="text-sm text-muted">No passes tracked.</p>}
              {formState.portPasses.map((pass) => (
                <div key={pass.id} className="rounded-2xl border border-border/80 bg-surface px-4 py-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <TextInput
                      label="Port Name"
                      value={pass.portName}
                      onChange={(value) =>
                        setFormState((prev) => ({
                          ...prev,
                          portPasses: prev.portPasses.map((item) =>
                            item.id === pass.id ? { ...item, portName: value } : item,
                          ),
                        }))
                      }
                      disabled={!complianceEditable}
                    />
                    <DateInput
                      label="Expiry"
                      value={pass.expiry}
                      onChange={(value) =>
                        setFormState((prev) => ({
                          ...prev,
                          portPasses: prev.portPasses.map((item) =>
                            item.id === pass.id ? { ...item, expiry: value } : item,
                          ),
                        }))
                      }
                      disabled={!complianceEditable}
                    />
                  </div>
                  {complianceEditable && (
                    <div className="mt-3 flex justify-end">
                      <Button variant="ghost" size="sm" onClick={() => handleRemovePortPass(pass.id)}>
                        Remove
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {complianceEditable && (
                <Button variant="ghost" size="sm" onClick={handleAddPortPass}>
                  Add Port Pass
                </Button>
              )}
              {formErrors.portPasses ? <p className="text-xs text-danger">{formErrors.portPasses}</p> : null}
            </div>
          </div>
        </div>
      </EntityDrawer>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete vehicle?"
        description="This removes the vehicle record for the tenant."
        confirmLabel="Delete"
        onConfirm={confirmDeleteVehicle}
        onCancel={() => setConfirmDeleteId(null)}
        destructive
      >
        {confirmDeleteId ? (
          <p>
            You are deleting <strong>{vehicles.find((vehicle) => vehicle.id === confirmDeleteId)?.identifier}</strong>.
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
