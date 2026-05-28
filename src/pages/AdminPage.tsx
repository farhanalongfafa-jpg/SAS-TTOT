import { Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader, Badge, Button } from '../ui';
import { useCan, useTenantFeatureFlags } from '../hooks/access';
import { useEntitiesStore } from '../stores/entitiesStore';
import type { FeatureFlagKey } from '../types';
import { useAuthStore } from '../stores/authStore';

const flagMetadata: Record<FeatureFlagKey, { label: string; description: string }> = {
  ff_live_tracking: { label: 'Live Tracking', description: 'Enable live GPS simulation within TTOS.' },
  ff_stop_requests: { label: 'Stop Requests', description: 'Expose mobile stop approvals to coordinators.' },
  ff_digital_chitsheet: { label: 'Digital Chit Sheets', description: 'Allow docs team to edit digital chit sheets.' },
  ff_claims_module: { label: 'Claims Module', description: 'Finance workflows for insurance claims.' },
  ff_compliance_checks: { label: 'Compliance Checks', description: 'Flag TnG / port pass expiries across fleet.' },
  ff_incident_module: { label: 'Incident Module', description: 'Track and resolve incident reports.' },
  ff_route_history: { label: 'Route History', description: 'Store breadcrumb history for missions.' },
  ff_profitability_kpi: { label: 'Profitability KPI', description: 'Show MTD profitability widget on dashboard.' },
};

export function AdminPage() {
  const canManageFlags = useCan('admin.flags.write');
  const tenantId = useAuthStore((state) => state.currentTenantId);
  const tenant = useEntitiesStore((state) => state.tenantsById[tenantId]);
  const updateFlag = useEntitiesStore((state) => state.updateTenantFeatureFlag);
  const featureFlags = useTenantFeatureFlags();

  if (!canManageFlags) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Access Restricted</CardTitle>
          <CardDescription>Only Admin or CEO roles may manage feature flags.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!tenant || !featureFlags) {
    return null;
  }

  const handleToggle = (flag: FeatureFlagKey) => {
    updateFlag(flag, !featureFlags[flag]);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Tenant Feature Flags"
        subtitle={`Tuning feature gates for ${tenant.name}`}
        actions={<Badge variant="success">{tenant.region}</Badge>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {Object.entries(flagMetadata).map(([flag, meta]) => {
          const key = flag as FeatureFlagKey;
          const enabled = featureFlags[key];
          return (
            <Card key={key} className="border-border/70">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{meta.label}</CardTitle>
                    <CardDescription>{meta.description}</CardDescription>
                  </div>
                  <Badge variant={enabled ? 'success' : 'outline'}>{enabled ? 'ENABLED' : 'OFF'}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Button variant={enabled ? 'secondary' : 'primary'} onClick={() => handleToggle(key)}>
                  {enabled ? 'Disable' : 'Enable'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
