import { useMemo } from 'react';
import { adminWorkflowItems, getWorkflowForJob, type WorkflowState } from '../data/adminWorkflow';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';
import { useTenantChitSheets, useTenantClients, useTenantJobs } from '../stores/entitiesStore';
import { formatCurrency } from '../lib/formatters';

export function ChitSheetPage() {
  const jobs = useTenantJobs();
  const clients = useTenantClients();
  const chitSheets = useTenantChitSheets();

  const rows = useMemo(
    () =>
      jobs
        .slice()
        .sort((a, b) => a.departureTime.localeCompare(b.departureTime))
        .map((job) => ({
          job,
          client: clients.find((client) => client.id === job.clientId),
          chit: chitSheets.find((chit) => chit.jobId === job.id),
          workflow: getWorkflowForJob(job.id),
        })),
    [chitSheets, clients, jobs],
  );

  const mondayStats = useMemo(() => {
    const scopedWorkflows = rows.map((row) => row.workflow).filter(Boolean);
    return {
      chitsReceived: scopedWorkflows.filter((item) => item?.serviceChit === 'received').length,
      receiptsMissing: scopedWorkflows.filter((item) => item?.driverReceipt === 'missing').length,
      pdfReady: scopedWorkflows.filter((item) => item?.pdfPack === 'merged').length,
      emailsSent: scopedWorkflows.filter((item) => item?.email === 'sent').length,
    };
  }, [rows]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Chit Sheet & Admin Documents"
        subtitle="Weekly Monday collection, service chit, driver receipt, scanning, PDF merge/compress, and Gmail sending status."
        actions={<Badge variant="success">{mondayStats.chitsReceived} chits received</Badge>}
      />

      <div className="grid gap-4 md:grid-cols-4">
        <WorkflowMetric label="Service Chit Received" value={mondayStats.chitsReceived} tone="success" />
        <WorkflowMetric label="Receipts Missing" value={mondayStats.receiptsMissing} tone="danger" />
        <WorkflowMetric label="PDF Packs Ready" value={mondayStats.pdfReady} tone="success" />
        <WorkflowMetric label="Gmail Sent" value={mondayStats.emailsSent} tone="outline" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monday Admin Collection Board</CardTitle>
          <CardDescription>
            Demo workflow follows the current SAS Travel admin routine: collect chits and receipts, prepare PV,
            generate invoice/SOA, scan, merge/compress, and email the client.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Job / Company</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Chit</th>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">PV</th>
                <th className="px-4 py-3">Invoice / SOA</th>
                <th className="px-4 py-3">Scan / PDF</th>
                <th className="px-4 py-3">Gmail</th>
                <th className="px-4 py-3">Collection Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map(({ job, client, chit, workflow }) => (
                <tr key={job.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-text">{job.reference}</p>
                    <p className="text-xs text-muted">{client?.name ?? workflow?.company ?? 'Client TBD'}</p>
                    {chit ? <p className="mt-1 text-xs text-muted">Chit ID: {chit.id}</p> : null}
                  </td>
                  <td className="px-4 py-4 font-semibold text-text">{formatCurrency(job.revenueValue)}</td>
                  <td className="px-4 py-4">
                    <StatusBadge value={workflow?.serviceChit ?? 'pending'} />
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge value={workflow?.driverReceipt ?? 'pending'} />
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge value={workflow?.paymentVoucher ?? 'pending'} />
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-2">
                      <StatusBadge value={workflow?.invoice ?? 'pending'} labelPrefix="Invoice" />
                      <StatusBadge value={workflow?.soa ?? 'pending'} labelPrefix="SOA" />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-2">
                      <StatusBadge value={workflow?.scanned ?? 'pending'} labelPrefix="Scan" />
                      <StatusBadge value={workflow?.pdfPack ?? 'queued'} labelPrefix="PDF" />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge value={workflow?.email ?? 'pending'} />
                  </td>
                  <td className="max-w-[280px] px-4 py-4 text-xs text-muted">
                    {workflow?.mondayCollection ?? 'No admin workflow note yet.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workflow Template</CardTitle>
          <CardDescription>Companies currently represented in the demo workflow.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[...new Set(adminWorkflowItems.map((item) => item.company))].map((company) => (
            <Badge key={company} variant="outline">
              {company}
            </Badge>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function WorkflowMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'success' | 'danger' | 'outline';
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <Badge variant={tone} className="text-[0.6rem]">
          Monday
        </Badge>
        <p className="mt-4 text-3xl font-semibold text-text">{value}</p>
        <p className="text-sm text-muted">{label}</p>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ value, labelPrefix }: { value: WorkflowState; labelPrefix?: string }) {
  const label = `${labelPrefix ? `${labelPrefix}: ` : ''}${value.replace('-', ' ')}`;
  return (
    <Badge variant={statusVariant(value)} className="whitespace-nowrap text-[0.65rem]">
      {label}
    </Badge>
  );
}

function statusVariant(value: WorkflowState): 'success' | 'warning' | 'danger' | 'outline' {
  if (['received', 'prepared', 'generated', 'merged', 'sent'].includes(value)) return 'success';
  if (['missing', 'hold'].includes(value)) return 'danger';
  if (['pending', 'queued', 'draft'].includes(value)) return 'warning';
  return 'outline';
}
