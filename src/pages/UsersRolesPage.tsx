import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';
import { getPermissionsForRole } from '../config/permissions';
import { useTenantUsers } from '../stores/entitiesStore';
import { useAuthStore } from '../stores/authStore';

export function UsersRolesPage() {
  const users = useTenantUsers();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const currentTenantId = useAuthStore((state) => state.currentTenantId);
  const setUser = useAuthStore((state) => state.setUser);
  const sortedUsers = users
    .slice()
    .sort((a, b) => roleOrder(a.role) - roleOrder(b.role) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User / Role Selection"
        subtitle="Switch between SIDIQ, NORA, MON, and RAHIMAH to demo role-based operations access."
        actions={<Badge variant="outline">{sortedUsers.length} demo users</Badge>}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {sortedUsers.map((user) => {
          const active = user.id === currentUserId;
          const permissions = Array.from(getPermissionsForRole(user.role));
          return (
            <Card
              key={user.id}
              className={active ? 'border-emerald-primary bg-emerald-primary/5' : undefined}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>{user.name}</CardTitle>
                    <CardDescription>{user.email}</CardDescription>
                  </div>
                  <Badge variant={active ? 'success' : 'outline'}>{user.role}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {permissions.slice(0, 4).map((permission) => (
                    <Badge key={permission} variant="outline" className="text-[0.6rem]">
                      {permission}
                    </Badge>
                  ))}
                </div>
                <Button
                  variant={active ? 'secondary' : 'primary'}
                  className="w-full"
                  onClick={() => setUser(user.id, currentTenantId)}
                >
                  {active ? 'Current User' : 'Switch User'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function roleOrder(role: string) {
  const order = ['CEO', 'Admin', 'Coordinator', 'Sales'];
  const index = order.indexOf(role);
  return index === -1 ? order.length : index;
}
