import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { PermissionId } from '../../types';
import { useCan } from '../../hooks/access';

interface RequirePermissionProps {
  permission: PermissionId;
  children: ReactNode;
  fallbackPath?: string;
}

export function RequirePermission({ permission, children, fallbackPath = '/app/dashboard' }: RequirePermissionProps) {
  const allowed = useCan(permission);
  if (!allowed) {
    return <Navigate to={fallbackPath} replace />;
  }
  return <>{children}</>;
}
