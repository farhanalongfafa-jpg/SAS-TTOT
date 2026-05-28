import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../../ui';
import { useTenantClients, useTenantJobs } from '../../stores/entitiesStore';

const filters = [
  { id: 'today', label: 'Today' },
  { id: 'active', label: 'Active' },
  { id: 'issues', label: 'Issues' },
  { id: 'adhoc', label: 'Adhoc' },
];

type FilterId = (typeof filters)[number]['id'];

function isToday(dateStr: string) {
  return dateStr.slice(0, 10) === new Date().toISOString().slice(0, 10);
}

export function JobsSidebar({ selectedJobId }: { selectedJobId?: string }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterId>('today');
  const jobs = useTenantJobs().slice().sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  const clients = useTenantClients();

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (search) {
        const term = search.toLowerCase();
        const client = clients.find((c) => c.id === job.clientId)?.name ?? '';
        if (
          !job.reference.toLowerCase().includes(term) &&
          !client.toLowerCase().includes(term)
        ) {
          return false;
        }
      }
      switch (filter) {
        case 'today':
          return isToday(job.departureTime);
        case 'active':
          return ['pre-trip', 'enroute', 'arrived'].includes(job.status);
        case 'issues':
          return ['exception', 'cancelled'].includes(job.status);
        case 'adhoc':
          return job.serviceType === 'adhoc';
        default:
          return true;
      }
    });
  }, [jobs, clients, search, filter]);

  return (
    <Card className="w-full max-w-xs border-border/80">
      <CardHeader>
        <CardTitle className="text-base">Jobs</CardTitle>
        <div className="mt-4 flex items-center gap-2">
          <input
            className="flex-1 rounded-full border border-border bg-background/80 px-3 py-2 text-sm"
            placeholder="Search reference or client"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {filters.map((pill) => (
            <Button
              key={pill.id}
              size="sm"
              variant={pill.id === filter ? 'primary' : 'ghost'}
              onClick={() => setFilter(pill.id)}
            >
              {pill.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="grid gap-2">
        {filteredJobs.map((job) => {
          const client = clients.find((c) => c.id === job.clientId);
          const isSelected = selectedJobId === job.id;
          return (
            <Link
              key={job.id}
              to={`/app/jobs/${job.id}`}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                isSelected
                  ? 'border-emerald-primary bg-emerald-primary/10 text-text'
                  : 'border-border bg-surface hover:border-emerald-primary/60'
              }`}
            >
              <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted">
                <span>{job.serviceType.replace('-', ' ')}</span>
                <span>{new Date(job.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-text">{job.reference}</p>
              <p className="text-xs text-muted">{client?.name ?? 'Client TBD'}</p>
              <Badge variant={statusVariant(job.status)} className="mt-2 text-[0.65rem]">
                {job.status.toUpperCase()}
              </Badge>
            </Link>
          );
        })}
        {filteredJobs.length === 0 && <p className="py-6 text-center text-sm text-muted">No jobs match filters.</p>}
      </CardContent>
    </Card>
  );
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'outline' {
  if (['completed', 'arrived'].includes(status)) return 'success';
  if (['pre-trip', 'scheduled', 'enroute'].includes(status)) return 'outline';
  if (['exception', 'cancelled'].includes(status)) return 'danger';
  return 'warning';
}
