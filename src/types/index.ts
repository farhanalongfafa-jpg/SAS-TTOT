export type Role = 'CEO' | 'Coordinator' | 'Admin' | 'Docs' | 'Driver' | 'Sales' | 'Marketing';

export type PermissionId =
  | 'ops.jobs.read'
  | 'ops.dispatch.assign'
  | 'ops.schedule.update'
  | 'ops.stop.approve'
  | 'ops.vehicle.read'
  | 'ops.vehicle.write'
  | 'ops.drivers.read'
  | 'ops.drivers.write'
  | 'docs.chitsheet.write'
  | 'docs.chitsheet.read'
  | 'finance.claims.approve'
  | 'admin.flags.write'
  | 'audit.read'
  | 'ops.incident.manage';

export interface Permission {
  id: PermissionId;
  label: string;
  roles: Role[];
}

export type FeatureFlagKey =
  | 'ff_live_tracking'
  | 'ff_stop_requests'
  | 'ff_digital_chitsheet'
  | 'ff_claims_module'
  | 'ff_compliance_checks'
  | 'ff_incident_module'
  | 'ff_route_history'
  | 'ff_profitability_kpi';

export interface FeatureFlags {
  ff_live_tracking: boolean;
  ff_stop_requests: boolean;
  ff_digital_chitsheet: boolean;
  ff_claims_module: boolean;
  ff_compliance_checks: boolean;
  ff_incident_module: boolean;
  ff_route_history: boolean;
  ff_profitability_kpi: boolean;
}

export interface TenantTheme {
  accent: string;
  logoUrl?: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  region: string;
  featureFlags: FeatureFlags;
  theme?: TenantTheme;
  deletedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenantId: string;
  timeZone: string;
  deletedAt?: string;
}

export type VehicleOperationalStatus =
  | 'available'
  | 'en-route'
  | 'maintenance'
  | 'compliance-hold'
  | 'incident'
  | 'AVAILABLE'
  | 'ON_JOB'
  | 'MAINTENANCE'
  | 'ACCIDENT'
  | 'BLOCKED_COMPLIANCE';

export type AutopassStatus = 'ACTIVE' | 'EXPIRED' | 'UNKNOWN';

export interface PortPass {
  id: string;
  portName: string;
  expiry?: string;
}

export interface ComplianceCredentials {
  tngCardId?: string;
  tngExpiry?: string;
  sgAutopass?: AutopassStatus;
  portPasses?: PortPass[];
}

export type VehicleType = 'VELLFIRE' | 'STAREX' | 'VAN' | 'BUS' | 'OTHER';

export interface Vehicle {
  id: string;
  identifier: string;
  tenantId: string;
  make: string;
  model: string;
  vehicleType?: VehicleType;
  capacity: number;
  status: VehicleOperationalStatus;
  notes?: string;
  odometerKm?: number;
  fuelLevelPct?: number;
  compliance: ComplianceCredentials;
  updatedAt?: string;
  deletedAt?: string;
}

export interface VehiclePosition {
  vehicleId: string;
  lat: number;
  lng: number;
  heading: number;
  speedKph: number;
}

export type DriverAvailabilityStatus =
  | 'on-duty'
  | 'off-duty'
  | 'standby'
  | 'leave'
  | 'AVAILABLE'
  | 'OFF_DUTY'
  | 'ON_JOB'
  | 'BREAK'
  | 'INCIDENT';

export interface Driver {
  id: string;
  name: string;
  tenantId: string;
  rating: number;
  status: DriverAvailabilityStatus;
  shift: string;
  riskTag?: string;
  preferredVehicleId?: string;
  phone?: string;
  notes?: string;
  lateCount?: number;
  noShowCount?: number;
  deletedAt?: string;
}

export interface Client {
  id: string;
  name: string;
  tenantId: string;
  sector: string;
  accountManagerId: string;
  deletedAt?: string;
}

export type ServiceType =
  | 'airport-transfer'
  | 'cross-border'
  | 'corporate-shipping'
  | 'adhoc'
  | 'tour';

export type JobLifecycleStatus =
  | 'scheduled'
  | 'pre-trip'
  | 'enroute'
  | 'arrived'
  | 'completed'
  | 'cancelled'
  | 'exception';

export interface StopRequest {
  id: string;
  sequence: number;
  type: 'pickup' | 'dropoff' | 'checkpoint';
  locationName: string;
  latitude: number;
  longitude: number;
  eta: string;
  status: 'pending' | 'arrived' | 'departed' | 'skipped';
  jobId?: string;
  deletedAt?: string;
}

export interface Job {
  id: string;
  reference: string;
  tenantId: string;
  clientId: string;
  driverId: string;
  vehicleId: string;
  status: JobLifecycleStatus;
  serviceType: ServiceType;
  departureTime: string;
  arrivalWindow: string;
  revenueValue: number;
  priority: 'low' | 'medium' | 'high';
  stops: StopRequest[];
  notes?: string;
  deletedAt?: string;
}

export interface ChitSheet {
  id: string;
  tenantId: string;
  jobId: string;
  preparedBy: string;
  instructions: string;
  deletedAt?: string;
}

export type IncidentSeverity = 'info' | 'minor' | 'major' | 'critical';

export interface Incident {
  id: string;
  tenantId: string;
  jobId?: string;
  vehicleId?: string;
  driverId?: string;
  severity: IncidentSeverity;
  description: string;
  status: 'open' | 'investigating' | 'closed';
  occurredAt: string;
  deletedAt?: string;
}

export type ClaimStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface Claim {
  id: string;
  tenantId: string;
  incidentId: string;
  amount: number;
  currency: string;
  status: ClaimStatus;
  deletedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  actorUserId: string;
  action: string;
  entity?: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

export interface AuditFilter {
  date?: string;
  action?: string;
  entity?: string;
}

export interface AppendAuditInput {
  tenantId?: string;
  actorUserId?: string;
  action: string;
  entity?: string;
  meta?: Record<string, unknown>;
  createdAt?: string;
}

export type ScenarioEvent = 'late-driver' | 'adhoc-job' | 'stop-request' | 'compliance-expiry';
