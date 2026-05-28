import { useMemo } from 'react';
import type { FeatureFlagKey, PermissionId } from '../types';
import { getPermissionsForRole } from '../config/permissions';
import { useEntitiesStore } from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';

export function useCan(permission: PermissionId): boolean {
  const currentUserId = useAuthStore((state) => state.currentUserId);
  return useEntitiesStore((state) => {
    const user = state.usersById[currentUserId];
    if (!user) return false;
    const permissions = getPermissionsForRole(user.role);
    return permissions.has(permission);
  });
}

export function useFeature(flag: FeatureFlagKey): boolean {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  return useEntitiesStore((state) => state.tenantsById[tenantId]?.featureFlags?.[flag] ?? false);
}

export function useTenantFeatureFlags() {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  return useEntitiesStore((state) => state.tenantsById[tenantId]?.featureFlags ?? null);
}

export function useRolePermissions() {
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const user = useEntitiesStore((state) => state.usersById[currentUserId]);
  return useMemo(() => (user ? Array.from(getPermissionsForRole(user.role)) : []), [user]);
}
