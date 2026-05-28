import type { Vehicle } from '../types';

const BLOCKED_STATUSES = new Set(['BLOCKED_COMPLIANCE', 'compliance-hold']);

const isPast = (value?: string) => {
  if (!value) return false;
  return new Date(value).getTime() < Date.now();
};

export function isComplianceOk(vehicle?: Vehicle | null): boolean {
  if (!vehicle) return true;
  const status = (vehicle.status ?? '').toString();
  if (BLOCKED_STATUSES.has(status)) return false;
  const compliance = vehicle.compliance;
  if (!compliance) return true;
  if (isPast(compliance.tngExpiry)) return false;
  if (compliance.sgAutopass === 'EXPIRED') return false;
  if (compliance.portPasses?.some((pass) => isPast(pass.expiry))) return false;
  return true;
}
