import type { Job, JobLifecycleStatus, VehiclePosition } from '../types';

type Coordinate = [number, number];

const DEFAULT_CENTER: Coordinate = [103.65, 1.6];
const MOVING_STATUSES = new Set<JobLifecycleStatus>(['pre-trip', 'enroute', 'arrived']);
const PARKED_STATUSES = new Set<JobLifecycleStatus>(['scheduled', 'exception']);
const HIDDEN_STATUSES = new Set<JobLifecycleStatus>(['cancelled', 'completed']);

export interface LiveVehiclePosition extends VehiclePosition {
  route: Coordinate[];
  jobId: string;
  reference: string;
  driverId: string;
  serviceType: Job['serviceType'];
  priority: Job['priority'];
  status: JobLifecycleStatus;
  label: string;
  etaMinutes: number;
  speedKph: number;
  isMoving: boolean;
}

export function buildLiveFleetSnapshot(jobs: Job[], now: number): LiveVehiclePosition[] {
  const candidatePositions = jobs
    .filter((job) => !HIDDEN_STATUSES.has(job.status))
    .map((job) => buildLiveVehiclePosition(job, now))
    .filter((position): position is LiveVehiclePosition => Boolean(position));

  const uniquePositions = new Map<string, LiveVehiclePosition>();

  for (const position of candidatePositions) {
    const existing = uniquePositions.get(position.vehicleId);
    if (!existing || shouldReplaceVehiclePosition(position, existing)) {
      uniquePositions.set(position.vehicleId, position);
    }
  }

  return Array.from(uniquePositions.values()).sort((left, right) =>
    left.reference.localeCompare(right.reference),
  );
}

function buildLiveVehiclePosition(job: Job, now: number): LiveVehiclePosition | null {
  const route = buildRoute(job);
  if (!route.length) return null;

  const hash = hashString(job.id);
  const cycleDurationMs = 6 * 60_000 + (hash % 180_000);
  const speedBias = getSpeedBias(job.serviceType);
  const isMoving = MOVING_STATUSES.has(job.status);
  const movingProgress = ((now + hash * 997) % cycleDurationMs) / cycleDurationMs;
  const parkedOffset = buildParkedOffset(hash);
  const parkedPoint: Coordinate = [
    route[0][0] + parkedOffset[0],
    route[0][1] + parkedOffset[1],
  ];

  const pathProgress =
    isMoving || shouldWarmStart(job, now)
      ? clamp(movingProgress, 0.02, 0.98)
      : PARKED_STATUSES.has(job.status)
      ? 0
      : movingProgress;

  const interpolation = interpolateAlongRoute(route, pathProgress);
  const position = isMoving || shouldWarmStart(job, now) ? interpolation.point : parkedPoint;
  const speedKph = isMoving ? Math.round((42 + (hash % 26)) * speedBias) : 0;
  const etaMinutes = isMoving
    ? Math.max(1, Math.round(((1 - pathProgress) * cycleDurationMs) / 60_000))
    : getParkedEtaMinutes(job, now);

  return {
    vehicleId: job.vehicleId,
    lat: position[1],
    lng: position[0],
    heading: isMoving ? interpolation.heading : 0,
    speedKph,
    route,
    jobId: job.id,
    reference: job.reference,
    driverId: job.driverId,
    serviceType: job.serviceType,
    priority: job.priority,
    status: job.status,
    label: job.reference.replace(/^SAS-/, '').replace(/^MHL-/, ''),
    etaMinutes,
    isMoving,
  };
}

function buildRoute(job: Job): Coordinate[] {
  const stops = job.stops
    .map((stop) => [stop.longitude, stop.latitude] as Coordinate)
    .filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]));

  if (!stops.length) return [DEFAULT_CENTER];

  const seed = hashString(job.id);
  const firstStop = stops[0];
  const depotAnchor = deriveAnchor(firstStop, seed);

  if (stops.length === 1) {
    const holdingPoint = deriveAnchor(firstStop, seed + 17);
    return [depotAnchor, firstStop, holdingPoint];
  }

  return [depotAnchor, ...stops];
}

function deriveAnchor(target: Coordinate, seed: number): Coordinate {
  const angle = ((seed % 360) * Math.PI) / 180;
  const lngOffset = Math.cos(angle) * 0.06;
  const latOffset = Math.sin(angle) * 0.035;
  return [target[0] - lngOffset, target[1] - latOffset];
}

function buildParkedOffset(seed: number): Coordinate {
  const angle = ((seed % 360) * Math.PI) / 180;
  return [Math.cos(angle) * 0.0025, Math.sin(angle) * 0.0018];
}

function shouldWarmStart(job: Job, now: number): boolean {
  if (job.status !== 'scheduled') return false;
  const departure = new Date(job.departureTime).getTime();
  if (!Number.isFinite(departure)) return false;
  return departure - now < 45 * 60_000;
}

function getParkedEtaMinutes(job: Job, now: number): number {
  const departure = new Date(job.departureTime).getTime();
  if (!Number.isFinite(departure)) return 0;
  return Math.max(0, Math.round((departure - now) / 60_000));
}

function interpolateAlongRoute(route: Coordinate[], progress: number) {
  if (route.length === 1) {
    return { point: route[0], heading: 0 };
  }

  const segmentProgress = progress * (route.length - 1);
  const segmentIndex = Math.min(route.length - 2, Math.floor(segmentProgress));
  const localProgress = segmentProgress - segmentIndex;
  const start = route[segmentIndex];
  const end = route[segmentIndex + 1];

  return {
    point: lerpCoordinate(start, end, localProgress),
    heading: computeHeading(start, end),
  };
}

function lerpCoordinate(start: Coordinate, end: Coordinate, progress: number): Coordinate {
  return [
    start[0] + (end[0] - start[0]) * progress,
    start[1] + (end[1] - start[1]) * progress,
  ];
}

function computeHeading(start: Coordinate, end: Coordinate): number {
  const radians = Math.atan2(end[0] - start[0], end[1] - start[1]);
  const degrees = (radians * 180) / Math.PI;
  return (degrees + 360) % 360;
}

function getSpeedBias(serviceType: Job['serviceType']): number {
  switch (serviceType) {
    case 'airport-transfer':
      return 1;
    case 'cross-border':
      return 0.92;
    case 'corporate-shipping':
      return 0.88;
    case 'tour':
      return 0.76;
    case 'adhoc':
      return 1.08;
    default:
      return 1;
  }
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function shouldReplaceVehiclePosition(
  incoming: LiveVehiclePosition,
  current: LiveVehiclePosition,
): boolean {
  if (incoming.isMoving !== current.isMoving) return incoming.isMoving;
  if (incoming.priority !== current.priority) return incoming.priority === 'high';
  return incoming.etaMinutes < current.etaMinutes;
}
