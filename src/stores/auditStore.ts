import { useMemo } from 'react';
import { create } from 'zustand';
import { sasSeed } from '../data/sasSeed';
import type { AppendAuditInput, AuditFilter, AuditLogEntry } from '../types';
import { createEntityId, nowIso } from '../lib/crud';
import { useAuthStore } from './authStore';

interface AuditState {
  auditLogs: AuditLogEntry[];
  filters: AuditFilter;
  appendAudit: (input: AppendAuditInput) => AuditLogEntry;
  setFilters: (filters: Partial<AuditFilter>) => void;
}

const applyFilters = (entries: AuditLogEntry[], filters: AuditFilter, tenantId?: string) =>
  entries
    .filter((entry) => (tenantId ? entry.tenantId === tenantId : true))
    .filter((entry) => (filters.action ? entry.action.includes(filters.action) : true))
    .filter((entry) => (filters.entity ? (entry.entity ?? '').includes(filters.entity) : true))
    .filter((entry) => (filters.date ? entry.createdAt.slice(0, 10) === filters.date : true));

export const useAuditStore = create<AuditState>((set) => ({
  auditLogs: [...sasSeed.auditLogs],
  filters: {},
  appendAudit: (input) => {
    const entry: AuditLogEntry = {
      id: input.entity ? `${input.entity}-${nowIso()}` : createEntityId('audit'),
      tenantId: input.tenantId ?? '',
      actorUserId: input.actorUserId ?? '',
      action: input.action,
      entity: input.entity,
      meta: input.meta,
      createdAt: input.createdAt ?? nowIso(),
    };

    set((state) => ({
      auditLogs: [entry, ...state.auditLogs],
    }));

    return entry;
  },
  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),
}));

export const useAuditEntries = () => {
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const auditLogs = useAuditStore((state) => state.auditLogs);
  const filters = useAuditStore((state) => state.filters);
  return useMemo(() => applyFilters(auditLogs, filters, tenantId), [auditLogs, filters, tenantId]);
};

export const useAuditFilters = () => useAuditStore((state) => state.filters);
export const useAuditFilterActions = () => useAuditStore((state) => state.setFilters);
