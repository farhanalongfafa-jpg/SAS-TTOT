import { create } from 'zustand';
import { sasSeed, defaultTenantId, defaultUserIdByTenant } from '../data/sasSeed';
import { useAuditStore } from './auditStore';
import type { AppendAuditInput } from '../types';

interface AuthState {
  currentTenantId: string;
  currentUserId: string;
  setTenant: (tenantId: string) => void;
  setUser: (userId: string, tenantId?: string) => void;
}

const defaultUserId = defaultUserIdByTenant[defaultTenantId] ?? Object.keys(sasSeed.usersById)[0];

export const useAuthStore = create<AuthState>((set, get) => ({
  currentTenantId: defaultTenantId,
  currentUserId: defaultUserId,
  setTenant: (tenantId) => {
    const fallbackUser = defaultUserIdByTenant[tenantId] ?? get().currentUserId;
    set({ currentTenantId: tenantId, currentUserId: fallbackUser });
    logAudit({
      tenantId,
      actorUserId: get().currentUserId,
      action: 'tenant.switch',
      entity: tenantId,
    });
  },
  setUser: (userId, tenantId) => {
    const resolvedUser = sasSeed.usersById[userId];
    const nextTenantId = tenantId ?? resolvedUser?.tenantId ?? get().currentTenantId;
    set({ currentUserId: userId, currentTenantId: nextTenantId });
    logAudit({
      tenantId: nextTenantId,
      actorUserId: userId,
      action: 'user.switch',
      entity: userId,
    });
  },
}));

function logAudit(input: AppendAuditInput) {
  useAuditStore.getState().appendAudit(input);
}

export const getCurrentTenantId = () => useAuthStore.getState().currentTenantId;
export const getCurrentUserId = () => useAuthStore.getState().currentUserId;
