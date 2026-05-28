import type { Permission, PermissionId, Role } from '../types';

export const permissionsCatalog: Permission[] = [
  { id: 'ops.jobs.read', label: 'View jobs', roles: ['CEO', 'Coordinator', 'Admin', 'Sales', 'Marketing'] },
  { id: 'ops.dispatch.assign', label: 'Assign drivers/vehicles', roles: ['CEO', 'Coordinator', 'Admin'] },
  { id: 'ops.schedule.update', label: 'Modify schedules', roles: ['CEO', 'Coordinator', 'Admin'] },
  { id: 'ops.stop.approve', label: 'Approve stop requests', roles: ['CEO', 'Coordinator', 'Admin', 'Docs'] },
  { id: 'ops.vehicle.read', label: 'View fleet details', roles: ['CEO', 'Coordinator', 'Admin', 'Sales'] },
  { id: 'ops.vehicle.write', label: 'Manage fleet vehicles', roles: ['CEO', 'Coordinator', 'Admin'] },
  { id: 'ops.drivers.read', label: 'View drivers', roles: ['CEO', 'Coordinator', 'Admin'] },
  { id: 'ops.drivers.write', label: 'Manage drivers', roles: ['CEO', 'Coordinator'] },
  { id: 'docs.chitsheet.read', label: 'Read chit sheets', roles: ['CEO', 'Coordinator', 'Admin', 'Docs'] },
  { id: 'docs.chitsheet.write', label: 'Edit chit sheets', roles: ['CEO', 'Admin', 'Docs'] },
  { id: 'finance.claims.approve', label: 'Approve claims', roles: ['CEO', 'Admin'] },
  { id: 'admin.flags.write', label: 'Manage feature flags', roles: ['CEO', 'Admin'] },
  { id: 'audit.read', label: 'View audit trail', roles: ['CEO', 'Admin'] },
  { id: 'ops.incident.manage', label: 'Handle incidents', roles: ['CEO', 'Admin', 'Coordinator'] },
];

const makeInitialMap = () => ({
  CEO: new Set<PermissionId>(),
  Coordinator: new Set<PermissionId>(),
  Admin: new Set<PermissionId>(),
  Docs: new Set<PermissionId>(),
  Driver: new Set<PermissionId>(),
  Sales: new Set<PermissionId>(),
  Marketing: new Set<PermissionId>(),
});

export const rolePermissionMap: Record<Role, Set<PermissionId>> = makeInitialMap();

permissionsCatalog.forEach((permission) => {
  permission.roles.forEach((role) => {
    rolePermissionMap[role].add(permission.id);
  });
});

export const getPermissionsForRole = (role: Role): Set<PermissionId> => rolePermissionMap[role] ?? new Set();
