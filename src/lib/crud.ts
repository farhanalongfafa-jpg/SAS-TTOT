import { getCurrentTenantId } from '../stores/authStore';

export function createEntityId(prefix: string): string {
  const unique = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${unique}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

type TenantScoped<T> = Record<string, T> | T[];

export function applyTenantFilter<T extends { tenantId: string; deletedAt?: string }>(
  collection: TenantScoped<T>,
  tenantId: string = getCurrentTenantId(),
): T[] {
  const values = Array.isArray(collection) ? collection : Object.values(collection);
  return values.filter((item) => item.tenantId === tenantId && !item.deletedAt);
}

export function assertTenantAccess(tenantId: string, entityName: string): void {
  const currentTenantId = getCurrentTenantId();
  if (tenantId !== currentTenantId) {
    throw new Error(`Tenant mismatch for ${entityName}. Expected ${currentTenantId}, received ${tenantId}`);
  }
}
