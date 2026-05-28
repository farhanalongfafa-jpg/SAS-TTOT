import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { AuditPage } from './pages/AuditPage';
import { JobsListPage } from './pages/JobsListPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { DevCrudPage } from './pages/DevCrudPage';
import { DriversPage } from './pages/DriversPage';
import { VehiclesPage } from './pages/VehiclesPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { ChitSheetPage } from './pages/ChitSheetPage';
import { BillingPage } from './pages/BillingPage';
import { UsersRolesPage } from './pages/UsersRolesPage';
import { RequirePermission } from './components/rbac/RequirePermission';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/app" element={<AppShell />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="command-center"
          element={
            <RequirePermission permission="ops.vehicle.read">
              <CommandCenterPage />
            </RequirePermission>
          }
        />
        <Route path="map" element={<Navigate to="/app/command-center" replace />} />
        <Route
          path="jobs"
          element={
            <RequirePermission permission="ops.jobs.read">
              <JobsListPage />
            </RequirePermission>
          }
        />
        <Route
          path="jobs/:jobId"
          element={
            <RequirePermission permission="ops.jobs.read">
              <JobDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="chit-sheet"
          element={
            <RequirePermission permission="docs.chitsheet.read">
              <ChitSheetPage />
            </RequirePermission>
          }
        />
        <Route path="docs" element={<Navigate to="/app/chit-sheet" replace />} />
        <Route
          path="billing"
          element={
            <RequirePermission permission="finance.claims.approve">
              <BillingPage />
            </RequirePermission>
          }
        />
        <Route path="invoice" element={<Navigate to="/app/billing" replace />} />
        <Route
          path="admin"
          element={
            <RequirePermission permission="admin.flags.write">
              <AdminPage />
            </RequirePermission>
          }
        />
        <Route path="settings" element={<Navigate to="/app/admin" replace />} />
        <Route
          path="users"
          element={
            <RequirePermission permission="ops.jobs.read">
              <UsersRolesPage />
            </RequirePermission>
          }
        />
        <Route path="roles" element={<Navigate to="/app/users" replace />} />
        <Route
          path="audit"
          element={
            <RequirePermission permission="audit.read">
              <AuditPage />
            </RequirePermission>
          }
        />
        <Route
          path="drivers"
          element={
            <RequirePermission permission="ops.drivers.read">
              <DriversPage />
            </RequirePermission>
          }
        />
        <Route
          path="vehicles"
          element={
            <RequirePermission permission="ops.vehicle.read">
              <VehiclesPage />
            </RequirePermission>
          }
        />
        <Route
          path="dev"
          element={
            <RequirePermission permission="admin.flags.write">
              <DevCrudPage />
            </RequirePermission>
          }
        />
        <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
    </Routes>
  );
}

export default App;
