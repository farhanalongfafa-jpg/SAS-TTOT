import type {
  AuditLogEntry,
  ChitSheet,
  Claim,
  Client,
  Driver,
  FeatureFlags,
  Incident,
  Job,
  StopRequest,
  Tenant,
  User,
  Vehicle,
} from '../types';

type JobRecord = Omit<Job, 'stops'> & { stopRequestIds: string[] };
type StopRequestRecord = StopRequest & { jobId: string };

interface SeedData {
  tenantsById: Record<string, Tenant>;
  usersById: Record<string, User>;
  driversById: Record<string, Driver>;
  vehiclesById: Record<string, Vehicle>;
  clientsById: Record<string, Client>;
  jobsById: Record<string, JobRecord>;
  stopRequestsById: Record<string, StopRequestRecord>;
  chitSheetsById: Record<string, ChitSheet>;
  incidentsById: Record<string, Incident>;
  claimsById: Record<string, Claim>;
  auditLogs: AuditLogEntry[];
}

const toRecord = <T extends { id: string }>(items: T[]): Record<string, T> =>
  items.reduce<Record<string, T>>((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});

const baseFlags: FeatureFlags = {
  ff_live_tracking: true,
  ff_stop_requests: true,
  ff_digital_chitsheet: true,
  ff_claims_module: true,
  ff_compliance_checks: true,
  ff_incident_module: true,
  ff_route_history: true,
  ff_profitability_kpi: true,
};

const cloneFlags = (overrides: Partial<FeatureFlags>): FeatureFlags => ({
  ...baseFlags,
  ...overrides,
});

const tenants: Tenant[] = [
  {
    id: 'tenant-sas',
    name: 'SAS Travel Malaysia',
    slug: 'sas-travel',
    region: 'Johor / Malaysia',
    featureFlags: cloneFlags({
      ff_route_history: false,
    }),
    theme: { accent: '#10b981' },
  },
  {
    id: 'tenant-meridian',
    name: 'SAS Partner Fleet Demo',
    slug: 'sas-partner-fleet',
    region: 'Malaysia',
    featureFlags: cloneFlags({
      ff_digital_chitsheet: false,
      ff_claims_module: false,
      ff_incident_module: false,
      ff_profitability_kpi: false,
    }),
    theme: { accent: '#0ea5e9' },
  },
];

const users: User[] = [
  {
    id: 'user-ceo-sidiq',
    name: 'SIDIQ',
    email: 'sidiq@sastravel.my',
    role: 'CEO',
    tenantId: 'tenant-sas',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  {
    id: 'user-admin-nora',
    name: 'NORA',
    email: 'nora@sastravel.my',
    role: 'Admin',
    tenantId: 'tenant-sas',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  {
    id: 'user-coord-mon',
    name: 'MON',
    email: 'mon@sastravel.my',
    role: 'Coordinator',
    tenantId: 'tenant-sas',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  {
    id: 'user-sales-rahimah',
    name: 'RAHIMAH',
    email: 'rahimah@sastravel.my',
    role: 'Sales',
    tenantId: 'tenant-sas',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  {
    id: 'user-ceo-partner',
    name: 'SIDIQ',
    email: 'sidiq.partner@sastravel.my',
    role: 'CEO',
    tenantId: 'tenant-meridian',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  {
    id: 'user-coord-partner',
    name: 'MON',
    email: 'mon.partner@sastravel.my',
    role: 'Coordinator',
    tenantId: 'tenant-meridian',
    timeZone: 'Asia/Kuala_Lumpur',
  },
];

const drivers: Driver[] = [
  {
    id: 'driver-001',
    name: 'Nadia Rahim',
    tenantId: 'tenant-sas',
    rating: 4.9,
    status: 'on-duty',
    shift: '0500-1400',
    preferredVehicleId: 'vehicle-urban-01',
  },
  {
    id: 'driver-002',
    name: 'Isaac Loh',
    tenantId: 'tenant-sas',
    rating: 4.7,
    status: 'on-duty',
    shift: '0600-1500',
  },
  {
    id: 'driver-003',
    name: 'Meeraj Singh',
    tenantId: 'tenant-sas',
    rating: 4.8,
    status: 'on-duty',
    shift: '0700-1600',
  },
  {
    id: 'driver-004',
    name: 'Kelvin Cho',
    tenantId: 'tenant-sas',
    rating: 4.4,
    status: 'on-duty',
    shift: '0800-1700',
    riskTag: 'late-prone',
  },
  {
    id: 'driver-005',
    name: 'Ivy Tham',
    tenantId: 'tenant-sas',
    rating: 4.6,
    status: 'standby',
    shift: 'flex',
  },
  {
    id: 'driver-006',
    name: 'Hakim Iskandar',
    tenantId: 'tenant-sas',
    rating: 4.5,
    status: 'on-duty',
    shift: '0400-1300',
  },
  {
    id: 'driver-007',
    name: 'Cheryl Ann',
    tenantId: 'tenant-sas',
    rating: 4.2,
    status: 'on-duty',
    shift: '1000-1900',
  },
  {
    id: 'driver-008',
    name: 'Rafi Iskan',
    tenantId: 'tenant-sas',
    rating: 4.1,
    status: 'off-duty',
    shift: 'rest',
  },
  {
    id: 'driver-009',
    name: 'Pei Fen Tan',
    tenantId: 'tenant-sas',
    rating: 4.3,
    status: 'on-duty',
    shift: '0900-1800',
  },
  {
    id: 'driver-010',
    name: 'Jonas Wu',
    tenantId: 'tenant-sas',
    rating: 4.0,
    status: 'leave',
    shift: 'leave',
  },
  {
    id: 'driver-m-01',
    name: 'Emil Farid',
    tenantId: 'tenant-meridian',
    rating: 4.8,
    status: 'on-duty',
    shift: '0600-1500',
  },
  {
    id: 'driver-m-02',
    name: 'Noor Hayati',
    tenantId: 'tenant-meridian',
    rating: 4.5,
    status: 'standby',
    shift: 'flex',
  },
];

const today = new Date();
const todayISO = today.toISOString().split('T')[0];

const mkDate = (time: string) => `${todayISO}T${time}:00+08:00`;

const vehicles: Vehicle[] = [
  {
    id: 'vehicle-urban-01',
    identifier: 'SAS-VEH-001',
    tenantId: 'tenant-sas',
    make: 'Mercedes',
    model: 'Vito Tourer',
    vehicleType: 'VAN',
    capacity: 10,
    status: 'AVAILABLE',
    odometerKm: 18420,
    fuelLevelPct: 72,
    updatedAt: mkDate('02:10'),
    compliance: {
      tngCardId: 'TNG-8831',
      tngExpiry: '2026-03-01',
      sgAutopass: 'ACTIVE',
      portPasses: [
        { id: 'portpass-001', portName: 'Senai Airport', expiry: '2026-11-15' },
        { id: 'portpass-002', portName: 'Pasir Gudang Port', expiry: '2026-12-30' },
      ],
    },
  },
  {
    id: 'vehicle-urban-02',
    identifier: 'SAS-VEH-002',
    tenantId: 'tenant-sas',
    make: 'Toyota',
    model: 'HiAce',
    vehicleType: 'VAN',
    capacity: 12,
    status: 'ON_JOB',
    odometerKm: 22110,
    fuelLevelPct: 44,
    updatedAt: mkDate('01:55'),
    compliance: {
      tngCardId: 'TNG-4410',
      tngExpiry: '2025-12-01',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-003', portName: 'Senai Logistics Hub', expiry: '2026-01-20' }],
    },
  },
  {
    id: 'vehicle-urban-03',
    identifier: 'SAS-VEH-003',
    tenantId: 'tenant-sas',
    make: 'Volvo',
    model: '9400',
    vehicleType: 'BUS',
    capacity: 40,
    status: 'MAINTENANCE',
    notes: 'Brake pads due today',
    odometerKm: 54122,
    fuelLevelPct: 18,
    updatedAt: mkDate('00:45'),
    compliance: {
      tngCardId: 'TNG-9921',
      tngExpiry: '2026-06-08',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-004', portName: 'Tanjung Pelepas Port', expiry: '2026-05-10' }],
    },
  },
  {
    id: 'vehicle-urban-04',
    identifier: 'SAS-VEH-004',
    tenantId: 'tenant-sas',
    make: 'Scania',
    model: 'Touring',
    vehicleType: 'BUS',
    capacity: 44,
    status: 'AVAILABLE',
    odometerKm: 33211,
    fuelLevelPct: 64,
    updatedAt: mkDate('04:05'),
    compliance: {
      tngCardId: 'TNG-6612',
      tngExpiry: '2025-07-01',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-005', portName: 'Johor Port', expiry: '2026-07-30' }],
    },
  },
  {
    id: 'vehicle-urban-05',
    identifier: 'SAS-VEH-005',
    tenantId: 'tenant-sas',
    make: 'Hyundai',
    model: 'Staria',
    vehicleType: 'VELLFIRE',
    capacity: 8,
    status: 'BLOCKED_COMPLIANCE',
    notes: 'TnG expired; block cross-border',
    odometerKm: 10910,
    fuelLevelPct: 52,
    updatedAt: mkDate('03:25'),
    compliance: {
      tngCardId: 'TNG-1203',
      tngExpiry: '2024-12-31',
      sgAutopass: 'UNKNOWN',
      portPasses: [{ id: 'portpass-006', portName: 'Woodlands Checkpoint', expiry: '2024-11-11' }],
    },
  },
  {
    id: 'vehicle-urban-06',
    identifier: 'SAS-VEH-006',
    tenantId: 'tenant-sas',
    make: 'Isuzu',
    model: 'Elf NMR',
    vehicleType: 'VAN',
    capacity: 5,
    status: 'ON_JOB',
    odometerKm: 41200,
    fuelLevelPct: 37,
    updatedAt: mkDate('02:45'),
    compliance: {
      tngCardId: 'TNG-7766',
      tngExpiry: '2025-08-10',
      sgAutopass: 'EXPIRED',
      portPasses: [{ id: 'portpass-007', portName: 'Pasir Gudang Port', expiry: '2026-12-12' }],
    },
  },
  {
    id: 'vehicle-urban-07',
    identifier: 'SAS-VEH-007',
    tenantId: 'tenant-sas',
    make: 'MAN',
    model: 'RR5',
    vehicleType: 'BUS',
    capacity: 36,
    status: 'ACCIDENT',
    notes: 'Minor accident overnight - under inspection',
    odometerKm: 48550,
    fuelLevelPct: 22,
    updatedAt: mkDate('01:15'),
    compliance: {
      tngCardId: 'TNG-5534',
      tngExpiry: '2026-01-31',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-008', portName: 'Johor Bahru Checkpoint', expiry: '2026-02-14' }],
    },
  },
  {
    id: 'vehicle-urban-08',
    identifier: 'SAS-VEH-008',
    tenantId: 'tenant-sas',
    make: 'Ford',
    model: 'Transit',
    vehicleType: 'STAREX',
    capacity: 12,
    status: 'AVAILABLE',
    odometerKm: 19110,
    fuelLevelPct: 88,
    updatedAt: mkDate('03:50'),
    compliance: {
      tngCardId: 'TNG-8830',
      tngExpiry: '2025-10-05',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-009', portName: 'Tuas Checkpoint', expiry: '2026-03-01' }],
    },
  },
  {
    id: 'vehicle-meridian-01',
    identifier: 'MHL-TRK-01',
    tenantId: 'tenant-meridian',
    make: 'DAF',
    model: 'XF',
    vehicleType: 'OTHER',
    capacity: 18,
    status: 'AVAILABLE',
    odometerKm: 60110,
    fuelLevelPct: 58,
    updatedAt: mkDate('04:20'),
    compliance: {
      tngCardId: 'TNG-4444',
      tngExpiry: '2025-09-09',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-010', portName: 'Tanjung Pelepas Port', expiry: '2026-12-12' }],
    },
  },
  {
    id: 'vehicle-meridian-02',
    identifier: 'MHL-TRK-02',
    tenantId: 'tenant-meridian',
    make: 'Volvo',
    model: 'FH16',
    vehicleType: 'OTHER',
    capacity: 20,
    status: 'MAINTENANCE',
    odometerKm: 71100,
    fuelLevelPct: 12,
    updatedAt: mkDate('00:15'),
    compliance: {
      tngCardId: 'TNG-5550',
      tngExpiry: '2025-05-05',
      sgAutopass: 'ACTIVE',
      portPasses: [{ id: 'portpass-011', portName: 'Pasir Gudang Port', expiry: '2026-06-01' }],
    },
  },
];

const clients: Client[] = [
  { id: 'client-maersk', name: 'Maersk', tenantId: 'tenant-sas', sector: 'Shipping / crew movement', accountManagerId: 'user-sales-rahimah' },
  { id: 'client-wilhelmsen', name: 'Wilhelmsen', tenantId: 'tenant-sas', sector: 'Maritime services', accountManagerId: 'user-sales-rahimah' },
  { id: 'client-basith', name: 'Basith', tenantId: 'tenant-sas', sector: 'Airport transfer', accountManagerId: 'user-sales-rahimah' },
  { id: 'client-mv-maritime', name: 'MV Maritime', tenantId: 'tenant-sas', sector: 'Port transfer', accountManagerId: 'user-sales-rahimah' },
  { id: 'client-proway', name: 'Proway Logistics', tenantId: 'tenant-sas', sector: 'Logistics support', accountManagerId: 'user-sales-rahimah' },
  { id: 'client-swift', name: 'Swift', tenantId: 'tenant-sas', sector: 'Crew transport', accountManagerId: 'user-sales-rahimah' },
  { id: 'client-partner-proway', name: 'Proway Logistics', tenantId: 'tenant-meridian', sector: 'Partner fleet', accountManagerId: 'user-coord-partner' },
];

const jobs: Job[] = [
  {
    id: 'job-1001',
    reference: 'SAS-MSK-1001',
    tenantId: 'tenant-sas',
    clientId: 'client-maersk',
    driverId: 'driver-001',
    vehicleId: 'vehicle-urban-01',
    status: 'pre-trip',
    serviceType: 'airport-transfer',
    departureTime: mkDate('04:30'),
    arrivalWindow: mkDate('06:00'),
    revenueValue: 680,
    priority: 'high',
    stops: [
      { id: 'stop-1001a', sequence: 1, type: 'pickup', locationName: 'Senai International Airport', latitude: 1.6413, longitude: 103.6696, eta: mkDate('04:45'), status: 'pending' },
      { id: 'stop-1001b', sequence: 2, type: 'dropoff', locationName: 'Tanjung Pelepas Port Gate 2', latitude: 1.3624, longitude: 103.5489, eta: mkDate('05:55'), status: 'pending' },
    ],
    notes: 'Maersk crew arrival. Service chit printed; collect driver receipt after toll and parking.',
  },
  {
    id: 'job-1002',
    reference: 'SAS-WLH-1002',
    tenantId: 'tenant-sas',
    clientId: 'client-wilhelmsen',
    driverId: 'driver-002',
    vehicleId: 'vehicle-urban-02',
    status: 'enroute',
    serviceType: 'corporate-shipping',
    departureTime: mkDate('05:15'),
    arrivalWindow: mkDate('06:45'),
    revenueValue: 920,
    priority: 'medium',
    stops: [
      { id: 'stop-1002a', sequence: 1, type: 'pickup', locationName: 'Johor Bahru Sentral', latitude: 1.462, longitude: 103.764, eta: mkDate('05:30'), status: 'departed' },
      { id: 'stop-1002b', sequence: 2, type: 'checkpoint', locationName: 'Pasir Gudang Port Security', latitude: 1.468, longitude: 103.9027, eta: mkDate('06:10'), status: 'pending' },
      { id: 'stop-1002c', sequence: 3, type: 'dropoff', locationName: 'Wilhelmsen Vessel Boarding Point', latitude: 1.447, longitude: 103.897, eta: mkDate('06:35'), status: 'pending' },
    ],
    notes: 'Checker to print handover copy. Gmail document pack required before invoice preparation.',
  },
  {
    id: 'job-1003',
    reference: 'SAS-BST-2001',
    tenantId: 'tenant-sas',
    clientId: 'client-basith',
    driverId: 'driver-006',
    vehicleId: 'vehicle-urban-06',
    status: 'scheduled',
    serviceType: 'airport-transfer',
    departureTime: mkDate('07:00'),
    arrivalWindow: mkDate('09:00'),
    revenueValue: 450,
    priority: 'high',
    stops: [
      { id: 'stop-1003a', sequence: 1, type: 'pickup', locationName: 'Kulai Hotel Pickup', latitude: 1.656, longitude: 103.603, eta: mkDate('07:15'), status: 'pending' },
      { id: 'stop-1003b', sequence: 2, type: 'dropoff', locationName: 'Senai International Airport', latitude: 1.6413, longitude: 103.6696, eta: mkDate('08:20'), status: 'pending' },
    ],
    notes: 'Basith airport transfer. Receipt missing until driver returns Monday collection pouch.',
  },
  {
    id: 'job-1004',
    reference: 'SAS-MVM-3100',
    tenantId: 'tenant-sas',
    clientId: 'client-mv-maritime',
    driverId: 'driver-003',
    vehicleId: 'vehicle-urban-03',
    status: 'cancelled',
    serviceType: 'corporate-shipping',
    departureTime: mkDate('09:00'),
    arrivalWindow: mkDate('13:00'),
    revenueValue: 1800,
    priority: 'medium',
    stops: [
      { id: 'stop-1004a', sequence: 1, type: 'pickup', locationName: 'Skudai SAS Depot', latitude: 1.537, longitude: 103.66, eta: mkDate('09:00'), status: 'skipped' },
      { id: 'stop-1004b', sequence: 2, type: 'dropoff', locationName: 'Pasir Gudang Port', latitude: 1.468, longitude: 103.9027, eta: mkDate('12:30'), status: 'skipped' },
    ],
    notes: 'Vehicle in maintenance. Keep job for cancelled billing and audit demonstration.',
  },
  {
    id: 'job-1005',
    reference: 'SAS-PWY-4400',
    tenantId: 'tenant-sas',
    clientId: 'client-proway',
    driverId: 'driver-004',
    vehicleId: 'vehicle-urban-05',
    status: 'exception',
    serviceType: 'adhoc',
    departureTime: mkDate('11:00'),
    arrivalWindow: mkDate('13:30'),
    revenueValue: 760,
    priority: 'high',
    stops: [
      { id: 'stop-1005a', sequence: 1, type: 'pickup', locationName: 'Proway Logistics Senai Hub', latitude: 1.6208, longitude: 103.676, eta: mkDate('11:30'), status: 'pending' },
      { id: 'stop-1005b', sequence: 2, type: 'dropoff', locationName: 'Tuas Checkpoint Holding Area', latitude: 1.347, longitude: 103.636, eta: mkDate('13:10'), status: 'pending' },
    ],
    notes: 'Compliance hold on assigned vehicle. Payment voucher should wait for resolved receipt.',
  },
  {
    id: 'job-1006',
    reference: 'SAS-SWF-5001',
    tenantId: 'tenant-sas',
    clientId: 'client-swift',
    driverId: 'driver-007',
    vehicleId: 'vehicle-urban-04',
    status: 'scheduled',
    serviceType: 'tour',
    departureTime: mkDate('10:00'),
    arrivalWindow: mkDate('18:00'),
    revenueValue: 2600,
    priority: 'medium',
    stops: [
      { id: 'stop-1006a', sequence: 1, type: 'pickup', locationName: 'Puteri Harbour Ferry Terminal', latitude: 1.417, longitude: 103.656, eta: mkDate('10:00'), status: 'pending' },
      { id: 'stop-1006b', sequence: 2, type: 'checkpoint', locationName: 'Johor Bahru City Square', latitude: 1.463, longitude: 103.764, eta: mkDate('12:00'), status: 'pending' },
      { id: 'stop-1006c', sequence: 3, type: 'dropoff', locationName: 'Skudai Crew Hotel', latitude: 1.537, longitude: 103.66, eta: mkDate('17:30'), status: 'pending' },
    ],
    notes: 'Swift weekly crew shuttle. Scan signed service chit before Gmail sending.',
  },
  {
    id: 'job-1007',
    reference: 'SAS-MSK-1201',
    tenantId: 'tenant-sas',
    clientId: 'client-maersk',
    driverId: 'driver-005',
    vehicleId: 'vehicle-urban-08',
    status: 'scheduled',
    serviceType: 'airport-transfer',
    departureTime: mkDate('12:15'),
    arrivalWindow: mkDate('13:45'),
    revenueValue: 620,
    priority: 'low',
    stops: [
      { id: 'stop-1007a', sequence: 1, type: 'pickup', locationName: 'Johor Bahru Sentral', latitude: 1.462, longitude: 103.764, eta: mkDate('12:15'), status: 'pending' },
      { id: 'stop-1007b', sequence: 2, type: 'dropoff', locationName: 'Senai International Airport', latitude: 1.6413, longitude: 103.6696, eta: mkDate('13:20'), status: 'pending' },
    ],
    notes: 'Invoice ready after driver receipt pouch is checked by NORA.',
  },
  {
    id: 'job-1008',
    reference: 'SAS-WLH-4501',
    tenantId: 'tenant-sas',
    clientId: 'client-wilhelmsen',
    driverId: 'driver-009',
    vehicleId: 'vehicle-urban-01',
    status: 'scheduled',
    serviceType: 'adhoc',
    departureTime: mkDate('14:00'),
    arrivalWindow: mkDate('15:00'),
    revenueValue: 380,
    priority: 'low',
    stops: [
      { id: 'stop-1008a', sequence: 1, type: 'pickup', locationName: 'SAS Travel Office, Skudai', latitude: 1.537, longitude: 103.66, eta: mkDate('14:00'), status: 'pending' },
      { id: 'stop-1008b', sequence: 2, type: 'dropoff', locationName: 'Wilhelmsen Johor Bahru Office', latitude: 1.491, longitude: 103.742, eta: mkDate('14:45'), status: 'pending' },
    ],
    notes: 'Checker print run and Gmail document sending to Wilhelmsen AP team.',
  },
  {
    id: 'job-1009',
    reference: 'SAS-MVM-2002',
    tenantId: 'tenant-sas',
    clientId: 'client-mv-maritime',
    driverId: 'driver-006',
    vehicleId: 'vehicle-urban-06',
    status: 'scheduled',
    serviceType: 'cross-border',
    departureTime: mkDate('15:00'),
    arrivalWindow: mkDate('20:00'),
    revenueValue: 2300,
    priority: 'high',
    stops: [
      { id: 'stop-1009a', sequence: 1, type: 'pickup', locationName: 'Pasir Gudang Port', latitude: 1.468, longitude: 103.9027, eta: mkDate('15:01'), status: 'pending' },
      { id: 'stop-1009b', sequence: 2, type: 'checkpoint', locationName: 'Johor Bahru CIQ', latitude: 1.455, longitude: 103.7645, eta: mkDate('16:30'), status: 'pending' },
      { id: 'stop-1009c', sequence: 3, type: 'dropoff', locationName: 'Woodlands Checkpoint Transfer Bay', latitude: 1.445, longitude: 103.768, eta: mkDate('18:45'), status: 'pending' },
    ],
    notes: 'Cross-border route. SOA line item will include toll, parking, and waiting time.',
  },
  {
    id: 'job-1010',
    reference: 'SAS-PWY-3101',
    tenantId: 'tenant-sas',
    clientId: 'client-proway',
    driverId: 'driver-002',
    vehicleId: 'vehicle-urban-02',
    status: 'scheduled',
    serviceType: 'corporate-shipping',
    departureTime: mkDate('16:30'),
    arrivalWindow: mkDate('22:30'),
    revenueValue: 2600,
    priority: 'medium',
    stops: [
      { id: 'stop-1010a', sequence: 1, type: 'pickup', locationName: 'Proway Logistics Senai Hub', latitude: 1.6208, longitude: 103.676, eta: mkDate('16:45'), status: 'pending' },
      { id: 'stop-1010b', sequence: 2, type: 'checkpoint', locationName: 'Kulai Toll Plaza', latitude: 1.656, longitude: 103.603, eta: mkDate('17:35'), status: 'pending' },
      { id: 'stop-1010c', sequence: 3, type: 'dropoff', locationName: 'Tanjung Pelepas Port Gate 1', latitude: 1.3624, longitude: 103.5489, eta: mkDate('20:30'), status: 'pending' },
    ],
    notes: 'Admin to merge service chit, driver receipt, and checker copy before billing.',
  },
  {
    id: 'job-1011',
    reference: 'SAS-SWF-5002',
    tenantId: 'tenant-sas',
    clientId: 'client-swift',
    driverId: 'driver-007',
    vehicleId: 'vehicle-urban-04',
    status: 'scheduled',
    serviceType: 'tour',
    departureTime: mkDate('18:00'),
    arrivalWindow: mkDate('22:00'),
    revenueValue: 1950,
    priority: 'medium',
    stops: [
      { id: 'stop-1011a', sequence: 1, type: 'pickup', locationName: 'Skudai Crew Hotel', latitude: 1.537, longitude: 103.66, eta: mkDate('18:00'), status: 'pending' },
      { id: 'stop-1011b', sequence: 2, type: 'dropoff', locationName: 'Puteri Harbour Ferry Terminal', latitude: 1.417, longitude: 103.656, eta: mkDate('21:20'), status: 'pending' },
    ],
    notes: 'Swift evening crew movement. Document scan pending in HP Smart queue.',
  },
  {
    id: 'job-1012',
    reference: 'SAS-BST-4502',
    tenantId: 'tenant-sas',
    clientId: 'client-basith',
    driverId: 'driver-004',
    vehicleId: 'vehicle-urban-08',
    status: 'scheduled',
    serviceType: 'adhoc',
    departureTime: mkDate('20:00'),
    arrivalWindow: mkDate('21:00'),
    revenueValue: 320,
    priority: 'low',
    stops: [
      { id: 'stop-1012a', sequence: 1, type: 'pickup', locationName: 'Basith Admin Office, Johor Bahru', latitude: 1.485, longitude: 103.761, eta: mkDate('20:00'), status: 'pending' },
      { id: 'stop-1012b', sequence: 2, type: 'dropoff', locationName: 'SAS Travel Office, Skudai', latitude: 1.537, longitude: 103.66, eta: mkDate('20:45'), status: 'pending' },
    ],
    notes: 'Monday admin routine: collect original service chit and missing receipt.',
  },
  // Partner fleet sample job
  {
    id: 'job-m-2001',
    reference: 'SAS-PWY-PARTNER-001',
    tenantId: 'tenant-meridian',
    clientId: 'client-partner-proway',
    driverId: 'driver-m-01',
    vehicleId: 'vehicle-meridian-01',
    status: 'enroute',
    serviceType: 'corporate-shipping',
    departureTime: mkDate('06:30'),
    arrivalWindow: mkDate('18:30'),
    revenueValue: 4200,
    priority: 'high',
    stops: [
      { id: 'stop-m-1', sequence: 1, type: 'pickup', locationName: 'Senai Logistics Hub', latitude: 1.6208, longitude: 103.676, eta: mkDate('06:30'), status: 'departed' },
      { id: 'stop-m-2', sequence: 2, type: 'dropoff', locationName: 'Tanjung Pelepas Port', latitude: 1.3624, longitude: 103.5489, eta: mkDate('18:00'), status: 'pending' },
    ],
    notes: 'Partner demo fleet for Proway billing comparison.',
  },
];

const jobsById: Record<string, JobRecord> = {};
const stopRequestsById: Record<string, StopRequestRecord> = {};

jobs.forEach((job) => {
  const stopIds: string[] = [];
  const { stops: jobStops, ...rest } = job;
  jobStops.forEach((stop) => {
    stopIds.push(stop.id);
    stopRequestsById[stop.id] = { ...stop, jobId: job.id };
  });

  jobsById[job.id] = {
    ...rest,
    stopRequestIds: stopIds,
  };
});

const chitSheets: ChitSheet[] = [
  {
    id: 'chit-1001',
    tenantId: 'tenant-sas',
    jobId: 'job-1003',
    preparedBy: 'user-coord-mon',
    instructions: 'Basith airport transfer service chit prepared; original receipt still missing.',
  },
  {
    id: 'chit-1002',
    tenantId: 'tenant-sas',
    jobId: 'job-1006',
    preparedBy: 'user-admin-nora',
    instructions: 'Swift crew movement chit printed; scan with HP Smart and compress PDF before Gmail sending.',
  },
];

const incidents: Incident[] = [
  {
    id: 'incident-701',
    tenantId: 'tenant-sas',
    jobId: 'job-1005',
    vehicleId: 'vehicle-urban-05',
    severity: 'minor',
    description: 'Compliance failure flagged before Tuas cross-border run.',
    status: 'open',
    occurredAt: mkDate('11:05'),
  },
  {
    id: 'incident-702',
    tenantId: 'tenant-sas',
    vehicleId: 'vehicle-urban-07',
    severity: 'major',
    description: 'Passenger-side scrape after Skudai hotel driveway accident.',
    status: 'investigating',
    occurredAt: mkDate('02:30'),
  },
];

const claims: Claim[] = [
  {
    id: 'claim-900',
    tenantId: 'tenant-sas',
    incidentId: 'incident-702',
    amount: 3800,
    currency: 'MYR',
    status: 'submitted',
  },
];

const auditLogs: AuditLogEntry[] = [
  {
    id: 'audit-1',
    tenantId: 'tenant-sas',
    actorUserId: 'user-admin-nora',
    action: 'seed.init',
    meta: { message: 'SAS Travel Malaysia demo seed loaded' },
    createdAt: mkDate('00:00'),
  },
  {
    id: 'audit-2',
    tenantId: 'tenant-sas',
    actorUserId: 'user-coord-mon',
    action: 'job.assign',
    entity: 'job-1003',
    meta: { driverId: 'driver-006', vehicleId: 'vehicle-urban-06' },
    createdAt: mkDate('06:10'),
  },
  {
    id: 'audit-3',
    tenantId: 'tenant-sas',
    actorUserId: 'user-admin-nora',
    action: 'payment-voucher.prepare',
    entity: 'job-1002',
    meta: { client: 'Wilhelmsen', checkerPrinted: true },
    createdAt: mkDate('06:30'),
  },
  {
    id: 'audit-4',
    tenantId: 'tenant-sas',
    actorUserId: 'user-coord-mon',
    action: 'gmail.send',
    entity: 'job-1006',
    meta: { client: 'Swift', attachment: 'merged-service-chit.pdf' },
    createdAt: mkDate('07:15'),
  },
  {
    id: 'audit-5',
    tenantId: 'tenant-meridian',
    actorUserId: 'user-ceo-partner',
    action: 'job.assign',
    entity: 'job-m-2001',
    meta: { driverId: 'driver-m-01' },
    createdAt: mkDate('05:45'),
  },
];

const defaultUserIdByTenant: Record<string, string> = users.reduce<Record<string, string>>((acc, user) => {
  if (!acc[user.tenantId]) {
    acc[user.tenantId] = user.id;
  }
  return acc;
}, {});

export const defaultTenantId = tenants[0]?.id ?? '';
export { defaultUserIdByTenant };

export const sasSeed: SeedData = {
  tenantsById: toRecord(tenants),
  usersById: toRecord(users),
  driversById: toRecord(drivers),
  vehiclesById: toRecord(vehicles),
  clientsById: toRecord(clients),
  jobsById,
  stopRequestsById,
  chitSheetsById: toRecord(chitSheets),
  incidentsById: toRecord(incidents),
  claimsById: toRecord(claims),
  auditLogs,
};
