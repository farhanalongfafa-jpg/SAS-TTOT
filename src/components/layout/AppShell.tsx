import { useMemo, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Badge, Button } from '../../ui';
import { cn } from '../../lib/cn';
import { useEntitiesStore } from '../../stores/entitiesStore';
import { useRolePermissions } from '../../hooks/access';
import type { PermissionId } from '../../types';
import { useAuthStore } from '../../stores/authStore';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  permission?: PermissionId;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/app/dashboard', icon: '📊', permission: 'ops.jobs.read' },
  { label: 'Command Center', path: '/app/command-center', icon: '🗺️', permission: 'ops.vehicle.read' },
  { label: 'Jobs', path: '/app/jobs', icon: '🗂️', permission: 'ops.jobs.read' },
  { label: 'Drivers', path: '/app/drivers', icon: '🧭', permission: 'ops.drivers.read' },
  { label: 'Vehicles', path: '/app/vehicles', icon: '🚚', permission: 'ops.vehicle.read' },
  { label: 'Chit Sheet', path: '/app/chit-sheet', icon: '📄', permission: 'docs.chitsheet.read' },
  { label: 'Billing', path: '/app/billing', icon: '🧾', permission: 'finance.claims.approve' },
  { label: 'Users / Roles', path: '/app/users', icon: '👥', permission: 'ops.jobs.read' },
  { label: 'Admin / Settings', path: '/app/admin', icon: '⚙️', permission: 'admin.flags.write' },
  { label: 'Audit Log', path: '/app/audit', icon: '📜', permission: 'audit.read' },
];

const getRoleBadgeVariant = (role?: string) => {
  if (!role) return 'default';
  if (role === 'CEO') return 'success';
  if (role === 'Admin' || role === 'Docs') return 'warning';
  return 'outline';
};

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const currentTenantId = useAuthStore((state) => state.currentTenantId);
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const setTenant = useAuthStore((state) => state.setTenant);
  const setUser = useAuthStore((state) => state.setUser);
  const tenantsById = useEntitiesStore((state) => state.tenantsById);
  const usersById = useEntitiesStore((state) => state.usersById);
  const vehiclesById = useEntitiesStore((state) => state.vehiclesById);
  const driversById = useEntitiesStore((state) => state.driversById);
  const rolePermissions = useRolePermissions();
  const tenants = useMemo(() => Object.values(tenantsById), [tenantsById]);
  const currentTenant = tenantsById[currentTenantId];
  const currentUser = usersById[currentUserId];
  const tenantUsers = useMemo(
    () =>
      Object.values(usersById).filter((user) => user.tenantId === currentTenantId && !user.deletedAt),
    [currentTenantId, usersById],
  );
  const tenantVehicles = useMemo(
    () =>
      Object.values(vehiclesById).filter(
        (vehicle) => vehicle.tenantId === currentTenantId && !vehicle.deletedAt,
      ),
    [currentTenantId, vehiclesById],
  );
  const tenantDrivers = useMemo(
    () =>
      Object.values(driversById).filter(
        (driver) => driver.tenantId === currentTenantId && !driver.deletedAt,
      ),
    [currentTenantId, driversById],
  );
  const stats = {
    vehicles: tenantVehicles.length,
    drivers: tenantDrivers.length,
  };
  const allowedNavItems = navItems.filter(
    (item) => !item.permission || rolePermissions.includes(item.permission),
  );

  return (
    <div className="flex min-h-screen flex-col bg-background text-text lg:flex-row">
      <aside
        className={cn(
          'relative flex w-full flex-col border-b border-border bg-surface/95 shadow-lg transition-all duration-300 lg:border-b-0 lg:border-r',
          collapsed ? 'lg:w-20' : 'lg:w-72',
        )}
      >
        <div className="flex items-center justify-between px-5 pb-6 pt-8">
          <div className={cn('flex flex-col', collapsed && 'items-center text-center')}>
            <span className="text-xs uppercase tracking-widest text-muted">SAS TTOS</span>
            {!collapsed && <strong className="text-lg">Travel Control</strong>}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="px-0"
          >
            {collapsed ? '›' : '‹'}
          </Button>
        </div>
        <nav className="flex flex-1 gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {allowedNavItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex min-w-max items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-background text-emerald-hover shadow-inner'
                    : 'text-muted hover:bg-background/80 hover:text-text',
                )
              }
            >
              <span className="flex items-center gap-3">
                <span className="text-lg" aria-hidden>
                  {item.icon}
                </span>
                {!collapsed && <span>{item.label}</span>}
              </span>
              {!collapsed && <span className="text-xs text-muted">›</span>}
            </NavLink>
          ))}
        </nav>
        <div className="hidden px-5 pb-8 lg:block">
          <div className="rounded-2xl border border-border bg-background/70 p-4 text-sm">
            <p className="font-semibold text-text">Ops Health · {currentTenant?.name ?? 'Tenant'}</p>
            <p className="mt-1 text-xs text-muted">
              {stats.vehicles} vehicles / {stats.drivers} drivers scoped to tenant
            </p>
          </div>
        </div>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 py-4 backdrop-blur lg:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-full border border-border bg-background px-3 py-1">
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">Tenant</p>
              <select
                className="w-full bg-transparent text-sm font-medium text-text outline-none"
                value={currentTenantId}
                onChange={(event) => setTenant(event.target.value)}
              >
                {tenants.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-full border border-border bg-background px-3 py-1">
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">User</p>
              <select
                className="w-full bg-transparent text-sm font-medium text-text outline-none"
                value={currentUserId}
                onChange={(event) => setUser(event.target.value, currentTenantId)}
              >
                {tenantUsers.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
            <Badge variant={getRoleBadgeVariant(currentUser?.role)}>
              {currentUser?.role ?? 'Unassigned'}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost">Live Mode</Button>
            <Button>New Mission</Button>
          </div>
        </header>
        <main className="flex-1 bg-background px-4 py-6 lg:px-6 lg:py-8">
          <div className="mx-auto w-full max-w-[1400px] space-y-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
