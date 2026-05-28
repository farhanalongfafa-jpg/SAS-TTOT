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
import { NumberInput, SelectField, TextArea, TextInput } from '../ui/crud/FormFields';
import { useTenantDrivers, useEntitiesStore } from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useCan } from '../hooks/access';
import type { Driver, DriverAvailabilityStatus } from '../types';
import { isNumber, required } from '../lib/validators';

interface DriverFormState {
  name: string;
  status: DriverAvailabilityStatus;
  phone: string;
  notes: string;
  lateCount: number | '';
  noShowCount: number | '';
}

type DriverFormErrors = Partial<Record<keyof DriverFormState, string | null>>;

const statusOptions: Array<{ value: DriverAvailabilityStatus; label: string }> = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'ON_JOB', label: 'On Job' },
  { value: 'OFF_DUTY', label: 'Off Duty' },
  { value: 'BREAK', label: 'Break' },
  { value: 'INCIDENT', label: 'Incident' },
  { value: 'on-duty', label: 'On Duty (Legacy)' },
  { value: 'off-duty', label: 'Off Duty (Legacy)' },
  { value: 'standby', label: 'Standby' },
  { value: 'leave', label: 'Leave' },
];

const defaultFormState: DriverFormState = {
  name: '',
  status: 'AVAILABLE',
  phone: '',
  notes: '',
  lateCount: 0,
  noShowCount: 0,
};

const formatStatusLabel = (status: DriverAvailabilityStatus) => {
  const option = statusOptions.find((item) => item.value === status);
  return option ? option.label : status;
};

const statusBadgeVariant = (status: DriverAvailabilityStatus): 'success' | 'warning' | 'danger' | 'outline' => {
  if (['AVAILABLE', 'on-duty', 'ON_JOB'].includes(status)) return 'success';
  if (['standby', 'BREAK'].includes(status)) return 'outline';
  if (['INCIDENT'].includes(status)) return 'danger';
  return 'warning';
};

export function DriversPage() {
  const tenantDrivers = useTenantDrivers();
  const drivers = useMemo(() => tenantDrivers.slice().sort((a, b) => a.name.localeCompare(b.name)), [tenantDrivers]);
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const createDriver = useEntitiesStore((state) => state.createDriver);
  const updateDriver = useEntitiesStore((state) => state.updateDriver);
  const deleteDriver = useEntitiesStore((state) => state.deleteDriver);
  const canWrite = useCan('ops.drivers.write');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingDriverId, setEditingDriverId] = useState<string | null>(null);
  const [formState, setFormState] = useState<DriverFormState>(defaultFormState);
  const [formErrors, setFormErrors] = useState<DriverFormErrors>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const columns: DataTableColumn<Driver>[] = [
    {
      key: 'name',
      header: 'Driver',
      cell: (driver) => (
        <div className="space-y-1">
          <p className="font-semibold text-text">{driver.name}</p>
          <p className="text-xs text-muted">Shift · {driver.shift}</p>
          {driver.riskTag ? (
            <Badge variant="warning" className="text-[0.65rem]">
              {driver.riskTag}
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (driver) => (
        <Badge variant={statusBadgeVariant(driver.status)} className="text-[0.65rem]">
          {formatStatusLabel(driver.status)}
        </Badge>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      cell: (driver) => <span className="text-sm text-text">{driver.phone ?? '—'}</span>,
    },
    {
      key: 'late',
      header: 'Late / No-Show',
      cell: (driver) => (
        <div className="text-xs text-muted">
          <span className="font-semibold text-text">{driver.lateCount ?? 0}</span> late ·{' '}
          <span className="font-semibold text-text">{driver.noShowCount ?? 0}</span> no-show
        </div>
      ),
    },
  ];

  const handleOpenCreate = () => {
    setEditingDriverId(null);
    setFormState(defaultFormState);
    setFormErrors({});
    setDrawerOpen(true);
  };

  const handleOpenEdit = (driver: Driver) => {
    if (!canWrite) return;
    setEditingDriverId(driver.id);
    setFormState({
      name: driver.name,
      status: driver.status,
      phone: driver.phone ?? '',
      notes: driver.notes ?? '',
      lateCount: driver.lateCount ?? 0,
      noShowCount: driver.noShowCount ?? 0,
    });
    setFormErrors({});
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setEditingDriverId(null);
    setFormState(defaultFormState);
    setFormErrors({});
  };

  const validateForm = () => {
    const errors: DriverFormErrors = {
      name: required('Name')(formState.name),
      status: required('Status')(formState.status),
      lateCount: isNumber('Late count')(formState.lateCount),
      noShowCount: isNumber('No-show count')(formState.noShowCount),
    };
    setFormErrors(errors);
    return Object.values(errors).every((error) => !error);
  };

  const buildPayload = () => ({
    name: formState.name,
    status: formState.status,
    phone: formState.phone || undefined,
    notes: formState.notes || undefined,
    lateCount: formState.lateCount === '' ? 0 : Number(formState.lateCount ?? 0),
    noShowCount: formState.noShowCount === '' ? 0 : Number(formState.noShowCount ?? 0),
  });

  const handleSave = () => {
    if (!canWrite) return;
    if (!validateForm()) return;
    const payload = buildPayload();
    if (editingDriverId) {
      updateDriver(editingDriverId, payload);
    } else {
      createDriver({
        tenantId,
        rating: 4.5,
        shift: 'flex',
        ...payload,
      });
    }
    handleCloseDrawer();
  };

  const requestDelete = (driverId: string) => {
    if (!canWrite) return;
    setConfirmDeleteId(driverId);
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteId) return;
    deleteDriver(confirmDeleteId);
    if (editingDriverId === confirmDeleteId) {
      handleCloseDrawer();
    }
    setConfirmDeleteId(null);
  };

  const confirmDeleteDriver = confirmDeleteId
    ? drivers.find((driver) => driver.id === confirmDeleteId)
    : null;

  const searchableText = (driver: Driver) =>
    [driver.name, driver.phone ?? '', driver.notes ?? '', driver.status, driver.shift].join(' ');

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Drivers"
        subtitle={`Scoped to ${drivers.length} driver${drivers.length === 1 ? '' : 's'} for this tenant.`}
        actions={
          canWrite ? (
            <Button onClick={handleOpenCreate}>Create Driver</Button>
          ) : undefined
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Driver Roster</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            rows={drivers}
            getRowId={(driver) => driver.id}
            onRowClick={canWrite ? handleOpenEdit : undefined}
            renderActions={
              canWrite
                ? (driver) => (
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(driver)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => requestDelete(driver.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  )
                : undefined
            }
            searchableText={searchableText}
            emptyState="No drivers for this tenant yet."
          />
        </CardContent>
      </Card>

      <EntityDrawer
        open={drawerOpen}
        title={editingDriverId ? 'Edit Driver' : 'Create Driver'}
        subtitle={editingDriverId ? 'Update driver profile details.' : 'Provision a driver for this tenant.'}
        onClose={handleCloseDrawer}
        onSave={canWrite ? handleSave : undefined}
        saveLabel={editingDriverId ? 'Save Changes' : 'Create Driver'}
        onDelete={editingDriverId && canWrite ? () => requestDelete(editingDriverId) : undefined}
        deleteLabel="Delete Driver"
      >
        <div className="space-y-4">
          <TextInput
            label="Name"
            value={formState.name}
            onChange={(value) => setFormState((prev) => ({ ...prev, name: value }))}
            required
            error={formErrors.name ?? null}
          />
          <SelectField
            label="Status"
            value={formState.status}
            onChange={(value) => setFormState((prev) => ({ ...prev, status: value as DriverAvailabilityStatus }))}
            options={statusOptions}
            required
            error={formErrors.status ?? null}
          />
          <TextInput
            label="Phone"
            value={formState.phone}
            onChange={(value) => setFormState((prev) => ({ ...prev, phone: value }))}
            placeholder="e.g. +60 12 345 6789"
          />
          <TextArea
            label="Notes"
            value={formState.notes}
            onChange={(value) => setFormState((prev) => ({ ...prev, notes: value }))}
            placeholder="Risk flags, language preferences, etc."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <NumberInput
              label="Late Count"
              value={formState.lateCount}
              onChange={(value) => setFormState((prev) => ({ ...prev, lateCount: value }))}
              helperText="Number of late arrivals tracked."
              error={formErrors.lateCount ?? null}
            />
            <NumberInput
              label="No-Show Count"
              value={formState.noShowCount}
              onChange={(value) => setFormState((prev) => ({ ...prev, noShowCount: value }))}
              helperText="Number of no-show incidents."
              error={formErrors.noShowCount ?? null}
            />
          </div>
        </div>
      </EntityDrawer>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete driver?"
        description="This action removes the driver profile for the current tenant."
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteId(null)}
        destructive
      >
        {confirmDeleteDriver ? (
          <p>
            You are deleting <strong>{confirmDeleteDriver.name}</strong>. Jobs referencing this driver will
            need reassignment.
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
