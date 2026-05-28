import { useMemo } from 'react';
import { create } from 'zustand';
import { sasSeed } from '../data/sasSeed';
import type {
  ChitSheet,
  Claim,
  Client,
  Driver,
  Incident,
  Job,
  StopRequest,
  Tenant,
  User,
  Vehicle,
  VehicleOperationalStatus,
} from '../types';
import { assertTenantAccess, createEntityId, nowIso } from '../lib/crud';
import { useAuditStore } from './auditStore';
import { getCurrentTenantId, getCurrentUserId, useAuthStore } from './authStore';

export type JobRecord = Omit<Job, 'stops'> & { stopRequestIds: string[] };
export type StopRequestRecord = StopRequest & { jobId: string };

type DeleteOptions = { soft?: boolean };

type EntityMap<T> = Record<string, T>;

interface EntitiesState {
  tenantsById: EntityMap<Tenant>;
  usersById: EntityMap<User>;
  driversById: EntityMap<Driver>;
  vehiclesById: EntityMap<Vehicle>;
  clientsById: EntityMap<Client>;
  jobsById: EntityMap<JobRecord>;
  stopRequestsById: EntityMap<StopRequestRecord>;
  chitSheetsById: EntityMap<ChitSheet>;
  incidentsById: EntityMap<Incident>;
  claimsById: EntityMap<Claim>;
}

interface EntitiesActions {
  createTenant: (payload: Omit<Tenant, 'id'> & { id?: string }) => Tenant;
  updateTenant: (id: string, patch: Partial<Omit<Tenant, 'id'>>) => Tenant;
  deleteTenant: (id: string, options?: DeleteOptions) => void;

  createUser: (payload: Omit<User, 'id'> & { id?: string }) => User;
  updateUser: (id: string, patch: Partial<Omit<User, 'id'>>) => User;
  deleteUser: (id: string, options?: DeleteOptions) => void;

  createDriver: (payload: Omit<Driver, 'id'> & { id?: string }) => Driver;
  updateDriver: (id: string, patch: Partial<Omit<Driver, 'id'>>) => Driver;
  deleteDriver: (id: string, options?: DeleteOptions) => void;

  createVehicle: (payload: Omit<Vehicle, 'id'> & { id?: string }) => Vehicle;
  updateVehicle: (id: string, patch: Partial<Omit<Vehicle, 'id'>>) => Vehicle;
  deleteVehicle: (id: string, options?: DeleteOptions) => void;

  createClient: (payload: Omit<Client, 'id'> & { id?: string }) => Client;
  updateClient: (id: string, patch: Partial<Omit<Client, 'id'>>) => Client;
  deleteClient: (id: string, options?: DeleteOptions) => void;

  createChitSheet: (payload: Omit<ChitSheet, 'id'> & { id?: string }) => ChitSheet;
  updateChitSheet: (id: string, patch: Partial<Omit<ChitSheet, 'id'>>) => ChitSheet;
  deleteChitSheet: (id: string, options?: DeleteOptions) => void;

  createIncident: (payload: Omit<Incident, 'id'> & { id?: string }) => Incident;
  updateIncident: (id: string, patch: Partial<Omit<Incident, 'id'>>) => Incident;
  deleteIncident: (id: string, options?: DeleteOptions) => void;

  createClaim: (payload: Omit<Claim, 'id'> & { id?: string }) => Claim;
  updateClaim: (id: string, patch: Partial<Omit<Claim, 'id'>>) => Claim;
  deleteClaim: (id: string, options?: DeleteOptions) => void;

  createJob: (payload: Omit<Job, 'id'> & { id?: string }) => Job;
  updateJob: (id: string, patch: Partial<Omit<Job, 'id' | 'tenantId'>> & { stops?: StopRequest[] }) => Job;
  deleteJob: (id: string, options?: DeleteOptions) => void;

  createStopRequest: (payload: StopRequest & { jobId: string; id?: string }) => StopRequestRecord;
  updateStopRequest: (id: string, patch: Partial<StopRequest>) => StopRequestRecord;
  deleteStopRequest: (id: string, options?: DeleteOptions) => void;

  getJobById: (id: string) => Job | undefined;
  listJobsByTenant: () => Job[];
  assignJobDriver: (jobId: string, driverId: string, vehicleId?: string) => void;
  updateJobSchedule: (jobId: string, departureTime: string, arrivalWindow?: string) => void;
  approveStopRequest: (jobId: string, stopId: string) => void;
  rejectStopRequest: (jobId: string, stopId: string) => void;
  updateTenantFeatureFlag: (flag: keyof Tenant['featureFlags'], enabled: boolean) => void;
}

type EntitiesStore = EntitiesState & EntitiesActions;

const initialState = (): EntitiesState => ({
  tenantsById: { ...sasSeed.tenantsById },
  usersById: { ...sasSeed.usersById },
  driversById: { ...sasSeed.driversById },
  vehiclesById: { ...sasSeed.vehiclesById },
  clientsById: { ...sasSeed.clientsById },
  jobsById: { ...sasSeed.jobsById },
  stopRequestsById: { ...sasSeed.stopRequestsById },
  chitSheetsById: { ...sasSeed.chitSheetsById },
  incidentsById: { ...sasSeed.incidentsById },
  claimsById: { ...sasSeed.claimsById },
});

const requireEntity = <T extends { id: string; deletedAt?: string }>(
  map: EntityMap<T>,
  id: string,
  entityName: string,
): T => {
  const entity = map[id];
  if (!entity) {
    throw new Error(`${entityName} ${id} not found`);
  }
  if (entity.deletedAt) {
    throw new Error(`${entityName} ${id} is deleted`);
  }
  return entity;
};

const deleteFromMap = <T extends { id: string; deletedAt?: string }>(
  map: EntityMap<T>,
  id: string,
  options?: DeleteOptions,
) => {
  if (options?.soft) {
    const entity = requireEntity(map, id, 'entity');
    return { ...map, [id]: { ...entity, deletedAt: nowIso() } };
  }
  const cloned = { ...map };
  delete cloned[id];
  return cloned;
};

const materializeJob = (jobRecord: JobRecord, state: EntitiesState): Job => ({
  ...jobRecord,
  stops: jobRecord.stopRequestIds
    .map((stopId) => state.stopRequestsById[stopId])
    .filter(Boolean)
    .map((stop) => ({ ...stop })),
});

const logAudit = (action: string, entity?: string, meta?: Record<string, unknown>, tenantId?: string) => {
  useAuditStore.getState().appendAudit({
    action,
    entity,
    meta,
    tenantId: tenantId ?? getCurrentTenantId(),
    actorUserId: getCurrentUserId(),
  });
};

export const useEntitiesStore = create<EntitiesStore>((set, get) => ({
  ...initialState(),
  createTenant: (payload) => {
    const id = payload.id ?? createEntityId('tenant');
    const entity: Tenant = { ...payload, id };
    set((state) => ({ tenantsById: { ...state.tenantsById, [id]: entity } }));
    logAudit('tenant.create', id, { name: entity.name }, entity.id);
    return entity;
  },
  updateTenant: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.tenantsById, id, 'Tenant');
      const updated = { ...existing, ...patch };
      return { tenantsById: { ...state.tenantsById, [id]: updated } };
    });
    const entity = get().tenantsById[id];
    logAudit('tenant.update', id, { patch });
    return entity;
  },
  deleteTenant: (id, options) => {
    set((state) => ({ tenantsById: deleteFromMap(state.tenantsById, id, options) }));
    logAudit('tenant.delete', id);
  },
  createUser: (payload) => {
    assertTenantAccess(payload.tenantId, 'User');
    const id = payload.id ?? createEntityId('user');
    const entity: User = { ...payload, id };
    set((state) => ({ usersById: { ...state.usersById, [id]: entity } }));
    logAudit('user.create', id, { email: entity.email }, entity.tenantId);
    return entity;
  },
  updateUser: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.usersById, id, 'User');
      assertTenantAccess(existing.tenantId, 'User');
      const updated = { ...existing, ...patch };
      return { usersById: { ...state.usersById, [id]: updated } };
    });
    const entity = get().usersById[id];
    logAudit('user.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteUser: (id, options) => {
    const tenantId = get().usersById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'User');
    set((state) => ({ usersById: deleteFromMap(state.usersById, id, options) }));
    logAudit('user.delete', id, undefined, tenantId);
  },
  createDriver: (payload) => {
    assertTenantAccess(payload.tenantId, 'Driver');
    const id = payload.id ?? createEntityId('driver');
    const entity: Driver = { ...payload, id };
    set((state) => ({ driversById: { ...state.driversById, [id]: entity } }));
    logAudit('driver.create', id, { name: entity.name }, entity.tenantId);
    return entity;
  },
  updateDriver: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.driversById, id, 'Driver');
      assertTenantAccess(existing.tenantId, 'Driver');
      const updated = { ...existing, ...patch };
      return { driversById: { ...state.driversById, [id]: updated } };
    });
    const entity = get().driversById[id];
    logAudit('driver.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteDriver: (id, options) => {
    const tenantId = get().driversById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'Driver');
    set((state) => ({ driversById: deleteFromMap(state.driversById, id, options) }));
    logAudit('driver.delete', id, undefined, tenantId);
  },
  createVehicle: (payload) => {
    assertTenantAccess(payload.tenantId, 'Vehicle');
    const id = payload.id ?? createEntityId('vehicle');
    const entity: Vehicle = { ...payload, id, updatedAt: nowIso() };
    set((state) => ({ vehiclesById: { ...state.vehiclesById, [id]: entity } }));
    logAudit('vehicle.create', id, { identifier: entity.identifier }, entity.tenantId);
    return entity;
  },
  updateVehicle: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.vehiclesById, id, 'Vehicle');
      assertTenantAccess(existing.tenantId, 'Vehicle');
      const updated: Vehicle = { ...existing, ...patch, updatedAt: nowIso() };
      return { vehiclesById: { ...state.vehiclesById, [id]: updated } };
    });
    const entity = get().vehiclesById[id];
    logAudit('vehicle.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteVehicle: (id, options) => {
    const tenantId = get().vehiclesById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'Vehicle');
    set((state) => ({ vehiclesById: deleteFromMap(state.vehiclesById, id, options) }));
    logAudit('vehicle.delete', id, undefined, tenantId);
  },
  createClient: (payload) => {
    assertTenantAccess(payload.tenantId, 'Client');
    const id = payload.id ?? createEntityId('client');
    const entity: Client = { ...payload, id };
    set((state) => ({ clientsById: { ...state.clientsById, [id]: entity } }));
    logAudit('client.create', id, { name: entity.name }, entity.tenantId);
    return entity;
  },
  updateClient: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.clientsById, id, 'Client');
      assertTenantAccess(existing.tenantId, 'Client');
      const updated = { ...existing, ...patch };
      return { clientsById: { ...state.clientsById, [id]: updated } };
    });
    const entity = get().clientsById[id];
    logAudit('client.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteClient: (id, options) => {
    const tenantId = get().clientsById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'Client');
    set((state) => ({ clientsById: deleteFromMap(state.clientsById, id, options) }));
    logAudit('client.delete', id, undefined, tenantId);
  },
  createChitSheet: (payload) => {
    assertTenantAccess(payload.tenantId, 'ChitSheet');
    const id = payload.id ?? createEntityId('chit');
    const entity: ChitSheet = { ...payload, id };
    set((state) => ({ chitSheetsById: { ...state.chitSheetsById, [id]: entity } }));
    logAudit('chitsheet.create', id, undefined, entity.tenantId);
    return entity;
  },
  updateChitSheet: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.chitSheetsById, id, 'ChitSheet');
      assertTenantAccess(existing.tenantId, 'ChitSheet');
      const updated = { ...existing, ...patch };
      return { chitSheetsById: { ...state.chitSheetsById, [id]: updated } };
    });
    const entity = get().chitSheetsById[id];
    logAudit('chitsheet.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteChitSheet: (id, options) => {
    const tenantId = get().chitSheetsById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'ChitSheet');
    set((state) => ({ chitSheetsById: deleteFromMap(state.chitSheetsById, id, options) }));
    logAudit('chitsheet.delete', id, undefined, tenantId);
  },
  createIncident: (payload) => {
    assertTenantAccess(payload.tenantId, 'Incident');
    const id = payload.id ?? createEntityId('incident');
    const entity: Incident = { ...payload, id };
    set((state) => ({ incidentsById: { ...state.incidentsById, [id]: entity } }));
    logAudit('incident.create', id, undefined, entity.tenantId);
    return entity;
  },
  updateIncident: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.incidentsById, id, 'Incident');
      assertTenantAccess(existing.tenantId, 'Incident');
      const updated = { ...existing, ...patch };
      return { incidentsById: { ...state.incidentsById, [id]: updated } };
    });
    const entity = get().incidentsById[id];
    logAudit('incident.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteIncident: (id, options) => {
    const tenantId = get().incidentsById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'Incident');
    set((state) => ({ incidentsById: deleteFromMap(state.incidentsById, id, options) }));
    logAudit('incident.delete', id, undefined, tenantId);
  },
  createClaim: (payload) => {
    assertTenantAccess(payload.tenantId, 'Claim');
    const id = payload.id ?? createEntityId('claim');
    const entity: Claim = { ...payload, id };
    set((state) => ({ claimsById: { ...state.claimsById, [id]: entity } }));
    logAudit('claim.create', id, undefined, entity.tenantId);
    return entity;
  },
  updateClaim: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.claimsById, id, 'Claim');
      assertTenantAccess(existing.tenantId, 'Claim');
      const updated = { ...existing, ...patch };
      return { claimsById: { ...state.claimsById, [id]: updated } };
    });
    const entity = get().claimsById[id];
    logAudit('claim.update', id, { patch }, entity.tenantId);
    return entity;
  },
  deleteClaim: (id, options) => {
    const tenantId = get().claimsById[id]?.tenantId ?? getCurrentTenantId();
    assertTenantAccess(tenantId, 'Claim');
    set((state) => ({ claimsById: deleteFromMap(state.claimsById, id, options) }));
    logAudit('claim.delete', id, undefined, tenantId);
  },
  createJob: (payload) => {
    assertTenantAccess(payload.tenantId, 'Job');
    const id = payload.id ?? createEntityId('job');
    const stops = payload.stops ?? [];
    set((state) => {
      const nextStops = { ...state.stopRequestsById };
      const stopRequestIds: string[] = [];
      stops.forEach((stop) => {
        const stopId = stop.id ?? createEntityId('stop');
        stopRequestIds.push(stopId);
        nextStops[stopId] = { ...stop, id: stopId, jobId: id };
      });
      const { stops: ignoredStops, ...rest } = payload;
      void ignoredStops;
      const record: JobRecord = {
        ...(rest as Omit<Job, 'stops'>),
        id,
        stopRequestIds,
      };
      return {
        jobsById: { ...state.jobsById, [id]: record },
        stopRequestsById: nextStops,
      };
    });
    const job = get().getJobById(id)!;
    logAudit('job.create', id, { reference: job.reference }, job.tenantId);
    return job;
  },
  updateJob: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.jobsById, id, 'Job');
      assertTenantAccess(existing.tenantId, 'Job');
      const nextStops = { ...state.stopRequestsById };
      let stopRequestIds = existing.stopRequestIds;
      if (patch.stops) {
        stopRequestIds.forEach((stopId) => delete nextStops[stopId]);
        stopRequestIds = [];
        patch.stops.forEach((stop) => {
          const stopId = stop.id ?? createEntityId('stop');
          stopRequestIds.push(stopId);
          nextStops[stopId] = { ...stop, id: stopId, jobId: id };
        });
      }
      const { stops: ignoredStops, ...restPatch } = patch;
      void ignoredStops;
      const updated: JobRecord = { ...existing, ...restPatch, stopRequestIds };
      return {
        jobsById: { ...state.jobsById, [id]: updated },
        stopRequestsById: nextStops,
      };
    });
    const job = get().getJobById(id)!;
    logAudit('job.update', id, { patch }, job.tenantId);
    return job;
  },
  deleteJob: (id, options) => {
    const jobRecord = get().jobsById[id];
    if (!jobRecord) throw new Error(`Job ${id} not found`);
    assertTenantAccess(jobRecord.tenantId, 'Job');
    set((state) => {
      const { [id]: deletedJob, ...remainingJobs } = state.jobsById;
      void deletedJob;
      const remainingStops = { ...state.stopRequestsById };
      jobRecord.stopRequestIds.forEach((stopId) => delete remainingStops[stopId]);
      if (options?.soft) {
        const softJob = { ...jobRecord, deletedAt: nowIso() };
        return {
          jobsById: { ...state.jobsById, [id]: softJob },
          stopRequestsById: remainingStops,
        };
      }
      return {
        jobsById: remainingJobs,
        stopRequestsById: remainingStops,
      };
    });
    logAudit('job.delete', id, undefined, jobRecord.tenantId);
  },
  createStopRequest: (payload) => {
    const jobRecord = get().jobsById[payload.jobId];
    if (!jobRecord) throw new Error(`Job ${payload.jobId} not found for stop request`);
    assertTenantAccess(jobRecord.tenantId, 'StopRequest');
    const id = payload.id ?? createEntityId('stop');
    const record: StopRequestRecord = { ...payload, id };
    set((state) => ({
      stopRequestsById: { ...state.stopRequestsById, [id]: record },
      jobsById: {
        ...state.jobsById,
        [payload.jobId]: {
          ...jobRecord,
          stopRequestIds: [...jobRecord.stopRequestIds, id],
        },
      },
    }));
    logAudit('stop.create', id, undefined, jobRecord.tenantId);
    return record;
  },
  updateStopRequest: (id, patch) => {
    set((state) => {
      const existing = requireEntity(state.stopRequestsById, id, 'StopRequest');
      const jobRecord = requireEntity(state.jobsById, existing.jobId, 'Job');
      assertTenantAccess(jobRecord.tenantId, 'StopRequest');
      const updated = { ...existing, ...patch };
      return { stopRequestsById: { ...state.stopRequestsById, [id]: updated } };
    });
    const record = get().stopRequestsById[id];
    const tenantId = get().jobsById[record.jobId].tenantId;
    logAudit('stop.update', id, { patch }, tenantId);
    return record;
  },
  deleteStopRequest: (id, options) => {
    const record = get().stopRequestsById[id];
    if (!record) throw new Error(`StopRequest ${id} not found`);
    const jobRecord = get().jobsById[record.jobId];
    assertTenantAccess(jobRecord.tenantId, 'StopRequest');
    set((state) => {
      const nextStops = deleteFromMap(state.stopRequestsById, id, options);
      const job = state.jobsById[record.jobId];
      return {
        stopRequestsById: nextStops,
        jobsById: {
          ...state.jobsById,
          [record.jobId]: {
            ...job,
            stopRequestIds: job.stopRequestIds.filter((stopId) => stopId !== id),
          },
        },
      };
    });
    logAudit('stop.delete', id, undefined, jobRecord.tenantId);
  },
  getJobById: (id) => {
    const state = get();
    const record = state.jobsById[id];
    if (!record || record.deletedAt) return undefined;
    return materializeJob(record, state);
  },
  listJobsByTenant: () => {
    const state = get();
    const tenantId = getCurrentTenantId();
    return Object.values(state.jobsById)
      .filter((job) => job.tenantId === tenantId && !job.deletedAt)
      .map((job) => materializeJob(job, state));
  },
  assignJobDriver: (jobId, driverId, vehicleId) => {
    const job = get().getJobById(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    assertTenantAccess(job.tenantId, 'Job');
    get().updateJob(jobId, { driverId, vehicleId: vehicleId ?? job.vehicleId });
    logAudit('job.assign', jobId, { driverId, vehicleId: vehicleId ?? job.vehicleId }, job.tenantId);
  },
  updateJobSchedule: (jobId, departureTime, arrivalWindow) => {
    const job = get().getJobById(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    get().updateJob(jobId, { departureTime, arrivalWindow: arrivalWindow ?? job.arrivalWindow });
    logAudit('schedule.update', jobId, { departureTime, arrivalWindow: arrivalWindow ?? job.arrivalWindow }, job.tenantId);
  },
  approveStopRequest: (jobId, stopId) => {
    const stop = get().stopRequestsById[stopId];
    if (!stop || stop.jobId !== jobId) throw new Error(`Stop ${stopId} not found for job ${jobId}`);
    get().updateStopRequest(stopId, { status: 'arrived' });
    const job = get().getJobById(jobId);
    logAudit('stop.approve', stopId, { jobId }, job?.tenantId);
  },
  rejectStopRequest: (jobId, stopId) => {
    const stop = get().stopRequestsById[stopId];
    if (!stop || stop.jobId !== jobId) throw new Error(`Stop ${stopId} not found for job ${jobId}`);
    get().updateStopRequest(stopId, { status: 'skipped' });
    const job = get().getJobById(jobId);
    logAudit('stop.reject', stopId, { jobId }, job?.tenantId);
  },
  updateTenantFeatureFlag: (flag, enabled) => {
    const tenantId = getCurrentTenantId();
    set((state) => ({
      tenantsById: {
        ...state.tenantsById,
        [tenantId]: {
          ...state.tenantsById[tenantId],
          featureFlags: { ...state.tenantsById[tenantId].featureFlags, [flag]: enabled },
        },
      },
    }));
    logAudit('feature.toggle', flag, { enabled }, tenantId);
  },
}));

export const useTenants = () => {
  const tenantsById = useEntitiesStore((state) => state.tenantsById);
  return useMemo(() => Object.values(tenantsById), [tenantsById]);
};

export const useTenantUsers = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const usersById = useEntitiesStore((state) => state.usersById);
  return useMemo(
    () => Object.values(usersById).filter((user) => user.tenantId === tenantId && !user.deletedAt),
    [tenantId, usersById],
  );
};

export const useTenantDrivers = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const driversById = useEntitiesStore((state) => state.driversById);
  return useMemo(
    () => Object.values(driversById).filter((driver) => driver.tenantId === tenantId && !driver.deletedAt),
    [driversById, tenantId],
  );
};

export const useTenantVehicles = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const vehiclesById = useEntitiesStore((state) => state.vehiclesById);
  return useMemo(
    () => Object.values(vehiclesById).filter((vehicle) => vehicle.tenantId === tenantId && !vehicle.deletedAt),
    [tenantId, vehiclesById],
  );
};

export const useTenantClients = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const clientsById = useEntitiesStore((state) => state.clientsById);
  return useMemo(
    () => Object.values(clientsById).filter((client) => client.tenantId === tenantId && !client.deletedAt),
    [clientsById, tenantId],
  );
};

export const useTenantChitSheets = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const chitSheetsById = useEntitiesStore((state) => state.chitSheetsById);
  return useMemo(
    () => Object.values(chitSheetsById).filter((chit) => chit.tenantId === tenantId && !chit.deletedAt),
    [chitSheetsById, tenantId],
  );
};

export const useTenantIncidents = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const incidentsById = useEntitiesStore((state) => state.incidentsById);
  return useMemo(
    () => Object.values(incidentsById).filter((incident) => incident.tenantId === tenantId && !incident.deletedAt),
    [incidentsById, tenantId],
  );
};

export const useTenantJobs = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const jobsById = useEntitiesStore((state) => state.jobsById);
  const stopRequestsById = useEntitiesStore((state) => state.stopRequestsById);
  return useMemo(
    () =>
      Object.values(jobsById)
        .filter((job) => job.tenantId === tenantId && !job.deletedAt)
        .map((job) => materializeJob(job, { stopRequestsById } as EntitiesState)),
    [jobsById, stopRequestsById, tenantId],
  );
};

export const useJobById = (jobId: string) => {
  const record = useEntitiesStore((state) => state.jobsById[jobId]);
  const stopRequestsById = useEntitiesStore((state) => state.stopRequestsById);
  return useMemo(() => {
    if (!record || record.deletedAt) return undefined;
    return materializeJob(record, { stopRequestsById } as EntitiesState);
  }, [record, stopRequestsById]);
};

export const useJobsForToday = () =>
  useTenantJobs().filter((job) => job.departureTime.slice(0, 10) === new Date().toISOString().slice(0, 10));

const ACTIVE_VEHICLE_STATUSES = new Set<VehicleOperationalStatus | string>([
  'available',
  'en-route',
  'AVAILABLE',
  'ON_JOB',
]);

export const useActiveVehicles = () =>
  useTenantVehicles().filter((vehicle) => ACTIVE_VEHICLE_STATUSES.has(vehicle.status));

const ACTIVE_DRIVER_STATUSES = new Set(['on-duty', 'AVAILABLE', 'ON_JOB']);

export const useDriversOnDuty = () =>
  useTenantDrivers().filter((driver) => ACTIVE_DRIVER_STATUSES.has(driver.status));
