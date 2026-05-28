export type WorkflowState =
  | 'received'
  | 'missing'
  | 'prepared'
  | 'generated'
  | 'pending'
  | 'queued'
  | 'merged'
  | 'sent'
  | 'hold'
  | 'draft'
  | 'not-required';

export interface AdminWorkflowItem {
  jobId: string;
  company: string;
  serviceChit: WorkflowState;
  driverReceipt: WorkflowState;
  paymentVoucher: WorkflowState;
  invoice: WorkflowState;
  soa: WorkflowState;
  scanned: WorkflowState;
  pdfPack: WorkflowState;
  email: WorkflowState;
  checker: WorkflowState;
  billingStatus: string;
  mondayCollection: string;
}

export interface CompanyBillingWorkflow {
  company: string;
  clientId: string;
  invoiceNo: string;
  amount: number;
  jobsIncluded: string[];
  soaStatus: WorkflowState;
  emailStatus: WorkflowState;
  billingStatus: string;
  nextAction: string;
}

export const adminWorkflowItems: AdminWorkflowItem[] = [
  {
    jobId: 'job-1001',
    company: 'Maersk',
    serviceChit: 'received',
    driverReceipt: 'missing',
    paymentVoucher: 'pending',
    invoice: 'draft',
    soa: 'pending',
    scanned: 'queued',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'prepared',
    billingStatus: 'Waiting for driver receipt',
    mondayCollection: 'Collect original chit and toll receipt from driver pouch.',
  },
  {
    jobId: 'job-1002',
    company: 'Wilhelmsen',
    serviceChit: 'received',
    driverReceipt: 'received',
    paymentVoucher: 'prepared',
    invoice: 'generated',
    soa: 'generated',
    scanned: 'received',
    pdfPack: 'merged',
    email: 'sent',
    checker: 'prepared',
    billingStatus: 'Ready for client billing',
    mondayCollection: 'Completed pack sent to AP mailbox.',
  },
  {
    jobId: 'job-1003',
    company: 'Basith',
    serviceChit: 'received',
    driverReceipt: 'missing',
    paymentVoucher: 'pending',
    invoice: 'draft',
    soa: 'pending',
    scanned: 'pending',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'prepared',
    billingStatus: 'Receipt chase',
    mondayCollection: 'Driver to return parking receipt before PV.',
  },
  {
    jobId: 'job-1004',
    company: 'MV Maritime',
    serviceChit: 'not-required',
    driverReceipt: 'not-required',
    paymentVoucher: 'hold',
    invoice: 'hold',
    soa: 'pending',
    scanned: 'not-required',
    pdfPack: 'not-required',
    email: 'pending',
    checker: 'hold',
    billingStatus: 'Cancelled job review',
    mondayCollection: 'Keep cancellation note for SOA audit trail.',
  },
  {
    jobId: 'job-1005',
    company: 'Proway Logistics',
    serviceChit: 'missing',
    driverReceipt: 'missing',
    paymentVoucher: 'hold',
    invoice: 'hold',
    soa: 'pending',
    scanned: 'pending',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'queued',
    billingStatus: 'Compliance hold',
    mondayCollection: 'Resolve TnG/Autopass issue before invoice.',
  },
  {
    jobId: 'job-1006',
    company: 'Swift',
    serviceChit: 'received',
    driverReceipt: 'received',
    paymentVoucher: 'prepared',
    invoice: 'generated',
    soa: 'generated',
    scanned: 'received',
    pdfPack: 'merged',
    email: 'sent',
    checker: 'prepared',
    billingStatus: 'Billed',
    mondayCollection: 'Archived in weekly Swift document bundle.',
  },
  {
    jobId: 'job-1007',
    company: 'Maersk',
    serviceChit: 'received',
    driverReceipt: 'pending',
    paymentVoucher: 'pending',
    invoice: 'draft',
    soa: 'pending',
    scanned: 'queued',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'prepared',
    billingStatus: 'Waiting for NORA checker review',
    mondayCollection: 'NORA to verify receipt pouch against service chit.',
  },
  {
    jobId: 'job-1008',
    company: 'Wilhelmsen',
    serviceChit: 'received',
    driverReceipt: 'received',
    paymentVoucher: 'prepared',
    invoice: 'generated',
    soa: 'generated',
    scanned: 'received',
    pdfPack: 'merged',
    email: 'sent',
    checker: 'prepared',
    billingStatus: 'Sent through Gmail',
    mondayCollection: 'Checker copy printed and sent to Wilhelmsen AP.',
  },
  {
    jobId: 'job-1009',
    company: 'MV Maritime',
    serviceChit: 'received',
    driverReceipt: 'pending',
    paymentVoucher: 'pending',
    invoice: 'draft',
    soa: 'generated',
    scanned: 'queued',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'prepared',
    billingStatus: 'Cross-border receipt pending',
    mondayCollection: 'Add toll, parking, and waiting time before final invoice.',
  },
  {
    jobId: 'job-1010',
    company: 'Proway Logistics',
    serviceChit: 'received',
    driverReceipt: 'received',
    paymentVoucher: 'prepared',
    invoice: 'generated',
    soa: 'generated',
    scanned: 'received',
    pdfPack: 'merged',
    email: 'queued',
    checker: 'prepared',
    billingStatus: 'Ready to email',
    mondayCollection: 'Merge service chit, receipt, and checker copy in iLovePDF.',
  },
  {
    jobId: 'job-1011',
    company: 'Swift',
    serviceChit: 'received',
    driverReceipt: 'pending',
    paymentVoucher: 'pending',
    invoice: 'draft',
    soa: 'pending',
    scanned: 'queued',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'prepared',
    billingStatus: 'HP Smart scan pending',
    mondayCollection: 'Scan evening crew chit and compress before Gmail.',
  },
  {
    jobId: 'job-1012',
    company: 'Basith',
    serviceChit: 'missing',
    driverReceipt: 'missing',
    paymentVoucher: 'pending',
    invoice: 'draft',
    soa: 'pending',
    scanned: 'pending',
    pdfPack: 'queued',
    email: 'pending',
    checker: 'queued',
    billingStatus: 'Monday admin collection',
    mondayCollection: 'Collect original service chit and missing receipt.',
  },
];

export const companyBillingWorkflows: CompanyBillingWorkflow[] = [
  {
    company: 'Maersk',
    clientId: 'client-maersk',
    invoiceNo: 'INV-SAS-MSK-0526',
    amount: 1300,
    jobsIncluded: ['SAS-MSK-1001', 'SAS-MSK-1201'],
    soaStatus: 'pending',
    emailStatus: 'pending',
    billingStatus: 'Waiting for receipts',
    nextAction: 'NORA to match driver receipts with Maersk service chits.',
  },
  {
    company: 'Wilhelmsen',
    clientId: 'client-wilhelmsen',
    invoiceNo: 'INV-SAS-WLH-0526',
    amount: 1300,
    jobsIncluded: ['SAS-WLH-1002', 'SAS-WLH-4501'],
    soaStatus: 'generated',
    emailStatus: 'sent',
    billingStatus: 'Sent',
    nextAction: 'Monitor Gmail reply and payment voucher acknowledgement.',
  },
  {
    company: 'Basith',
    clientId: 'client-basith',
    invoiceNo: 'INV-SAS-BST-0526',
    amount: 770,
    jobsIncluded: ['SAS-BST-2001', 'SAS-BST-4502'],
    soaStatus: 'pending',
    emailStatus: 'pending',
    billingStatus: 'Monday collection',
    nextAction: 'Collect missing service chit and driver receipt.',
  },
  {
    company: 'MV Maritime',
    clientId: 'client-mv-maritime',
    invoiceNo: 'INV-SAS-MVM-0526',
    amount: 2300,
    jobsIncluded: ['SAS-MVM-2002'],
    soaStatus: 'generated',
    emailStatus: 'pending',
    billingStatus: 'Cross-border review',
    nextAction: 'Add toll and waiting-time receipt before final email.',
  },
  {
    company: 'Proway Logistics',
    clientId: 'client-proway',
    invoiceNo: 'INV-SAS-PWY-0526',
    amount: 3360,
    jobsIncluded: ['SAS-PWY-4400', 'SAS-PWY-3101'],
    soaStatus: 'generated',
    emailStatus: 'queued',
    billingStatus: 'Ready to email',
    nextAction: 'Compress merged PDF pack and send through Gmail.',
  },
  {
    company: 'Swift',
    clientId: 'client-swift',
    invoiceNo: 'INV-SAS-SWF-0526',
    amount: 4550,
    jobsIncluded: ['SAS-SWF-5001', 'SAS-SWF-5002'],
    soaStatus: 'generated',
    emailStatus: 'sent',
    billingStatus: 'Partially billed',
    nextAction: 'Scan evening crew chit and append to weekly SOA.',
  },
];

const workflowByJobId = new Map(adminWorkflowItems.map((item) => [item.jobId, item]));

export function getWorkflowForJob(jobId: string): AdminWorkflowItem | undefined {
  return workflowByJobId.get(jobId);
}
