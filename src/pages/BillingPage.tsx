import { useMemo } from 'react';
import { companyBillingWorkflows, type WorkflowState } from '../data/adminWorkflow';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';
import { useTenantClients, useTenantJobs } from '../stores/entitiesStore';
import { formatCurrency } from '../lib/formatters';

export function BillingPage() {
  const jobs = useTenantJobs();
  const clients = useTenantClients();
  const tenantClientIds = new Set(clients.map((client) => client.id));
  const billingRows = companyBillingWorkflows.filter((workflow) => tenantClientIds.has(workflow.clientId));

  const totals = useMemo(
    () => ({
      amount: billingRows.reduce((sum, row) => sum + row.amount, 0),
      sent: billingRows.filter((row) => row.emailStatus === 'sent').length,
      soaGenerated: billingRows.filter((row) => row.soaStatus === 'generated').length,
      pending: billingRows.filter((row) => row.emailStatus !== 'sent').length,
    }),
    [billingRows],
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Billing / Invoice"
        subtitle="Company-based invoice, SOA, payment voucher, PDF pack, and Gmail sending workflow for SAS Travel."
        actions={<Badge variant="success">{formatCurrency(totals.amount)} demo billing</Badge>}
      />

      <div className="grid gap-4 md:grid-cols-4">
        <BillingMetric label="Billing Amount" value={formatCurrency(totals.amount)} />
        <BillingMetric label="SOA Generated" value={totals.soaGenerated.toString()} />
        <BillingMetric label="Email Sent" value={totals.sent.toString()} />
        <BillingMetric label="Pending Action" value={totals.pending.toString()} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Billing Board</CardTitle>
          <CardDescription>
            Maersk, Wilhelmsen, Basith, MV Maritime, Proway Logistics, and Swift demo billing status.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Jobs Included</th>
                <th className="px-4 py-3">SOA</th>
                <th className="px-4 py-3">Gmail</th>
                <th className="px-4 py-3">Billing Status</th>
                <th className="px-4 py-3">Next Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {billingRows.map((row) => (
                <tr key={row.clientId} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-text">{row.company}</p>
                    <p className="text-xs text-muted">{clients.find((client) => client.id === row.clientId)?.sector}</p>
                  </td>
                  <td className="px-4 py-4 font-semibold text-text">{row.invoiceNo}</td>
                  <td className="px-4 py-4 font-semibold text-text">{formatCurrency(row.amount)}</td>
                  <td className="px-4 py-4">
                    <div className="flex max-w-[260px] flex-wrap gap-2">
                      {row.jobsIncluded.map((reference) => (
                        <Badge key={reference} variant="outline" className="text-[0.6rem]">
                          {reference}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge value={row.soaStatus} />
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge value={row.emailStatus} />
                  </td>
                  <td className="px-4 py-4">
                    <Badge variant={row.emailStatus === 'sent' ? 'success' : 'warning'}>
                      {row.billingStatus}
                    </Badge>
                  </td>
                  <td className="max-w-[320px] px-4 py-4 text-xs text-muted">{row.nextAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Source Jobs</CardTitle>
          <CardDescription>Revenue values are shown in RM and mapped from current tenant jobs.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {jobs.slice(0, 9).map((job) => (
            <div key={job.id} className="rounded-2xl border border-border bg-background/70 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-text">{job.reference}</p>
                  <p className="text-xs text-muted">{job.serviceType.replace('-', ' ')}</p>
                </div>
                <p className="font-semibold text-text">{formatCurrency(job.revenueValue)}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function BillingMetric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-2xl font-semibold text-text">{value}</p>
        <p className="text-sm text-muted">{label}</p>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ value }: { value: WorkflowState }) {
  return (
    <Badge variant={statusVariant(value)} className="whitespace-nowrap text-[0.65rem]">
      {value.replace('-', ' ')}
    </Badge>
  );
}

function statusVariant(value: WorkflowState): 'success' | 'warning' | 'danger' | 'outline' {
  if (['generated', 'sent', 'prepared', 'received', 'merged'].includes(value)) return 'success';
  if (['hold', 'missing'].includes(value)) return 'danger';
  if (['pending', 'queued', 'draft'].includes(value)) return 'warning';
  return 'outline';
}
