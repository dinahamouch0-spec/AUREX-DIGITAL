/** What each form asks for. Forms are generated from this, and validated by domain/schema.ts. */
import * as C from '@/domain/constants';
import { invoiceView } from '@/domain/finance';
import { fmtExact as fmtMoney } from '@/domain/money';
import { addMonths, today } from '@/domain/dates';
import { isMoneyGoal } from '@/domain/goals';
import type { Data, TableName } from '@/domain/schema';

type V = Record<string, any>;
export type Kind = 'text' | 'textarea' | 'money' | 'int' | 'number' | 'date' | 'time' | 'select' | 'ref' | 'url' | 'email' | 'tel' | 'check' | 'image' | 'tags';
export interface FieldDef {
  k: string; label: string; kind?: Kind | ((v: V) => Kind); required?: boolean; hint?: string | ((v: V, d: Data) => string);
  options?: readonly string[] | ((v: V) => readonly string[]);
  /** For 'ref': which table, and which rows to offer. */
  table?: TableName; rows?: (d: Data, v: V) => { id: string; label: string }[];
  /** Blank means "unknown" (null) rather than zero. */
  nullable?: boolean; show?: (v: V, d: Data) => boolean; full?: boolean; group?: string;
}
export interface FormDef { title: string; fields: FieldDef[]; defaults?: (d: Data) => V; onChange?: (k: string, v: V, d: Data) => V }

const client: FieldDef = { k: 'clientId', label: 'Client', kind: 'ref', table: 'clients', rows: (d, v) => d.clients.filter((c) => !c.archived || c.id === v.clientId).map((c) => ({ id: c.id, label: c.name })) };
const project: FieldDef = { k: 'projectId', label: 'Project', kind: 'ref', table: 'projects', rows: (d, v) => d.projects.filter((p) => (!p.archived || p.id === v.projectId) && (!v.clientId || !p.clientId || p.clientId === v.clientId)).map((p) => ({ id: p.id, label: p.name })) };
const notes: FieldDef = { k: 'notes', label: 'Notes', kind: 'textarea', full: true };
const priority: FieldDef = { k: 'priority', label: 'Priority', kind: 'select', options: C.PRIORITIES };
const service: FieldDef = { k: 'service', label: 'Service type', kind: 'select', options: C.SERVICE_TYPES };
const source: FieldDef = { k: 'source', label: 'Acquisition source', kind: 'select', options: C.SOURCES };

const income = (v: V) => v.type === 'Income' || v.type === 'Refund';
const moved = (v: V) => v.type !== 'Transfer';

export const FORMS: Partial<Record<TableName, FormDef>> = {
  clients: {
    title: 'client', defaults: () => ({ dateAdded: today() }),
    fields: [
      { k: 'name', label: 'Company or business name', required: true, full: true },
      { k: 'contact', label: 'Contact person' }, { k: 'email', label: 'Email', kind: 'email' },
      { k: 'phone', label: 'Phone', kind: 'tel' }, { k: 'whatsapp', label: 'WhatsApp', kind: 'tel', hint: 'Include the country code, such as +961' },
      { k: 'instagram', label: 'Instagram' }, { k: 'website', label: 'Website', kind: 'url' },
      { k: 'country', label: 'Country' }, { k: 'industry', label: 'Industry' },
      { k: 'status', label: 'Status', kind: 'select', options: C.CLIENT_STATUSES }, priority, source,
      { k: 'lifetimeValueCents', label: 'Estimated lifetime value', kind: 'money', nullable: true, hint: 'An estimate. Never counted as revenue.' },
      { k: 'dateAdded', label: 'Date added', kind: 'date' }, { k: 'lastContact', label: 'Last contact', kind: 'date' },
      { k: 'nextFollowUp', label: 'Next follow-up', kind: 'date' }, { k: 'nextAction', label: 'Next action' },
      { k: 'tags', label: 'Tags', kind: 'tags', full: true, hint: 'Separate with commas' }, notes,
    ],
  },
  communications: {
    title: 'contact entry', defaults: () => ({ date: today() }),
    fields: [
      { ...client, required: true }, { k: 'date', label: 'Date', kind: 'date', required: true },
      { k: 'channel', label: 'Channel', kind: 'select', options: C.COMM_CHANNELS }, { k: 'direction', label: 'Direction', kind: 'select', options: ['Outbound', 'Inbound'] },
      { k: 'summary', label: 'What was said', kind: 'textarea', required: true, full: true, hint: 'A record for you. Nothing is sent to the client.' },
    ],
  },
  deals: {
    title: 'deal',
    fields: [
      { k: 'title', label: 'Deal title', required: true, full: true }, client, service,
      { k: 'stage', label: 'Stage', kind: 'select', options: C.DEAL_STAGES }, priority,
      { k: 'estimatedCents', label: 'Estimated value', kind: 'money' },
      { k: 'agreedCents', label: 'Agreed value', kind: 'money', nullable: true, hint: 'Leave blank until a price is agreed' },
      { k: 'probability', label: 'Probability %', kind: 'number', nullable: true, hint: (v) => `Blank uses the stage estimate (${C.STAGE_PROBABILITY[v.stage as C.DealStage] ?? 0}%)` },
      { k: 'expectedClose', label: 'Expected closing date', kind: 'date' }, source,
      { k: 'nextAction', label: 'Next action' }, { k: 'followUp', label: 'Follow-up date', kind: 'date' },
      { ...project, label: 'Linked project' },
      { k: 'lossReason', label: 'Loss reason', full: true, show: (v) => v.stage === 'Lost' }, notes,
    ],
  },
  projects: {
    title: 'project',
    fields: [
      { k: 'name', label: 'Project name', required: true, full: true }, client, service,
      { k: 'agreedCents', label: 'Agreed price', kind: 'money' },
      { k: 'agreement', label: 'Agreement', kind: 'select', options: C.AGREEMENTS, hint: 'Conditional money is shown apart from money owed' },
      { k: 'status', label: 'Workflow stage', kind: 'select', options: C.PROJECT_STATUSES }, priority,
      { k: 'statusNote', label: 'Status note', full: true },
      { k: 'startDate', label: 'Start date', kind: 'date' }, { k: 'deadline', label: 'Deadline', kind: 'date' },
      { k: 'completedAt', label: 'Work completed on', kind: 'date', hint: 'Separate from payment. Filled in when delivered.' },
      { k: 'progress', label: 'Progress %', kind: 'number' }, { k: 'revisionsAllowed', label: 'Revisions included', kind: 'int' },
      { k: 'previewUrl', label: 'Preview link', kind: 'url' }, { k: 'finalUrl', label: 'Final website link', kind: 'url' },
      { k: 'description', label: 'Description', kind: 'textarea', full: true }, notes,
    ],
  },
  tasks: {
    title: 'task', defaults: () => ({ dueDate: today() }),
    fields: [
      { k: 'title', label: 'Task', required: true, full: true },
      { k: 'area', label: 'Area', kind: 'select', options: C.TASK_AREAS }, priority,
      { k: 'dueDate', label: 'Due date', kind: 'date' },
      { k: 'recurrence', label: 'Repeats', kind: 'select', options: C.RECURRENCES, hint: 'The next one is created when you complete this one' },
      client, project,
      { k: 'dealId', label: 'Deal', kind: 'ref', table: 'deals', rows: (d) => d.deals.map((x) => ({ id: x.id, label: x.title })) }, notes,
    ],
  },
  events: {
    title: 'event', defaults: () => ({ date: today() }),
    fields: [{ k: 'title', label: 'Event', required: true, full: true }, { k: 'date', label: 'Date', kind: 'date', required: true }, { k: 'time', label: 'Time', kind: 'time' }, client, project, notes],
  },
  transactions: {
    title: 'transaction', defaults: () => ({ type: 'Income', category: 'Deposit', date: today(), method: 'Whish Money' }),
    onChange: (k, v, d) => {
      if (k === 'type') return { ...v, category: v.type === 'Expense' ? 'Software subscriptions' : v.type === 'Income' ? 'Deposit' : v.type === 'Refund' ? 'Refund' : 'Internal transfer', ...(income(v) ? {} : { invoiceId: '' }) };
      if (k === 'invoiceId') { const i = d.invoices.find((x) => x.id === v.invoiceId); if (i) return { ...v, clientId: i.clientId, projectId: i.projectId }; }
      if (k === 'projectId') { const p = d.projects.find((x) => x.id === v.projectId); if (p && !v.clientId) return { ...v, clientId: p.clientId }; }
      return v;
    },
    fields: [
      { k: 'type', label: 'Type', kind: 'select', options: C.TXN_TYPES }, { k: 'amountCents', label: 'Amount', kind: 'money', required: true },
      { k: 'category', label: 'Category', kind: 'select', options: (v) => (v.type === 'Expense' ? C.EXPENSE_CATEGORIES : C.INCOME_CATEGORIES), show: (v) => v.type === 'Income' || v.type === 'Expense' },
      { k: 'date', label: 'Date', kind: 'date', required: true },
      { k: 'status', label: 'Status', kind: 'select', options: C.TXN_STATUSES, hint: 'Only completed money counts in totals' },
      { k: 'method', label: 'Payment method', kind: 'select', options: C.PAYMENT_METHODS, show: moved },
      { k: 'fromAccount', label: 'From account', show: (v) => !moved(v), required: true }, { k: 'toAccount', label: 'To account', show: (v) => !moved(v), required: true, hint: 'Transfers never count as revenue or expenses' },
      {
        k: 'invoiceId', label: 'Invoice', kind: 'ref', show: income,
        rows: (d, v) => d.invoices.filter((i) => i.id === v.invoiceId || (i.state === 'Issued' && (!v.clientId || i.clientId === v.clientId) && (v.type === 'Refund' || invoiceView(i, d.transactions).balance > 0))).map((i) => ({ id: i.id, label: `${i.number} (${fmtMoney(invoiceView(i, d.transactions).balance)} due)` })),
      },
      { ...client, show: moved }, { ...project, show: moved },
      { k: 'upworkJobId', label: 'Upwork job', kind: 'ref', rows: (d) => d.upworkJobs.map((j) => ({ id: j.id, label: j.title })), show: (v, d) => moved(v) && d.upworkJobs.length > 0 },
      { k: 'recurrence', label: 'Recurring cost', kind: 'select', options: C.RECURRENCES, show: (v) => v.type === 'Expense', hint: 'Used for reporting. Each charge is still recorded by you.' },
      { k: 'description', label: 'Description', full: true },
    ],
  },
  connects: {
    title: 'Connects entry', defaults: () => ({ date: today() }),
    fields: [
      { k: 'kind', label: 'Type', kind: 'select', options: ['Purchase', 'Adjustment'] }, { k: 'date', label: 'Date', kind: 'date', required: true },
      { k: 'count', label: 'Connects', kind: 'int', required: true, hint: 'An adjustment can be negative' },
      { k: 'costCents', label: 'Cost', kind: 'money', show: (v) => v.kind === 'Purchase', hint: 'Recorded once as a business expense in Finance' }, { ...notes },
    ],
  },
  upworkJobs: {
    title: 'Upwork job',
    onChange: (k, v) => (k === 'status' && ['Viewed', 'Interview', 'Offer', 'Hired'].includes(v.status) ? { ...v, wasViewed: true } : v),
    fields: [
      { k: 'title', label: 'Job title', required: true, full: true }, { k: 'jobUrl', label: 'Job link', kind: 'url', full: true },
      { k: 'status', label: 'Proposal status', kind: 'select', options: C.UPWORK_STATUSES }, { k: 'submittedAt', label: 'Submission date', kind: 'date' },
      { k: 'budgetCents', label: 'Advertised budget', kind: 'money', nullable: true }, { k: 'proposedCents', label: 'Proposed price', kind: 'money', nullable: true },
      { k: 'clientCountry', label: 'Client country' }, { k: 'paymentVerified', label: 'Payment verification', kind: 'select', options: C.VERIFICATION },
      { k: 'hireRate', label: 'Client hire rate %', kind: 'number', nullable: true }, { k: 'clientRating', label: 'Client rating (0 to 5)', kind: 'number', nullable: true },
      { k: 'proposalsCount', label: 'Proposals already sent', kind: 'int', nullable: true }, { k: 'connectsRequired', label: 'Connects required', kind: 'int', nullable: true },
      { k: 'connectsSpent', label: 'Connects spent', kind: 'int' }, { k: 'interview', label: 'Interview status', kind: 'select', options: C.INTERVIEW_STATUSES },
      { k: 'relevance', label: 'Relevance to our services (1 to 5)', kind: 'int', nullable: true }, { k: 'complexity', label: 'Complexity (1 to 5)', kind: 'int', nullable: true },
      { k: 'contractCents', label: 'Contract value', kind: 'money', nullable: true, hint: 'Agreed, not received. Record earnings separately.' }, { k: 'outcome', label: 'Outcome' },
      { k: 'wasViewed', label: 'The client viewed this proposal', kind: 'check', full: true },
      { k: 'coverLetter', label: 'Cover letter', kind: 'textarea', full: true }, notes,
    ],
  },
  portfolio: {
    title: 'portfolio item',
    fields: [
      { k: 'name', label: 'Project name', required: true }, { k: 'url', label: 'Website', kind: 'url' },
      { k: 'thumbnail', label: 'Thumbnail', kind: 'image', full: true },
      { k: 'kind', label: 'Client relationship', kind: 'select', options: C.PORTFOLIO_KINDS }, service,
      { k: 'publication', label: 'Website status', kind: 'select', options: C.PUBLICATION }, { k: 'upworkProfile', label: 'Upwork profile', kind: 'select', options: C.UPWORK_PROFILE }, { k: 'permission', label: 'Permission to publish', kind: 'select', options: C.PERMISSIONS },
      { k: 'industry', label: 'Industry' }, { k: 'technologies', label: 'Technologies' },
      { k: 'featured', label: 'Featured', kind: 'check', full: true }, { k: 'description', label: 'Description, English', kind: 'textarea', full: true },
      { k: 'descriptionAr', label: 'Description, Arabic', kind: 'textarea', full: true },
    ],
  },
  goals: {
    title: 'goal',
    fields: [
      { k: 'name', label: 'Goal', required: true, full: true },
      { k: 'metric', label: 'How progress is measured', kind: 'select', options: C.GOAL_METRICS, full: true, hint: (v) => GOAL_HINT[v.metric] ?? '' },
      { k: 'target', label: 'Target', kind: (v) => (isMoneyGoal(v as never) ? 'money' : 'int'), required: true }, { k: 'category', label: 'Category', kind: 'select', options: C.GOAL_CATEGORIES },
      { k: 'startDate', label: 'Start date', kind: 'date' }, { k: 'deadline', label: 'Deadline', kind: 'date' },
      { k: 'status', label: 'Status', kind: 'select', options: C.GOAL_STATUSES },
      { k: 'isAnnualTarget', label: 'Show as the annual target on Overview', kind: 'check', full: true }, notes,
    ],
  },
  savings: {
    title: 'savings entry', defaults: () => ({ date: today() }),
    fields: [
      { k: 'kind', label: 'Type', kind: 'select', options: C.SAVINGS_KINDS }, { k: 'amountCents', label: 'Amount', kind: 'money', required: true },
      { k: 'date', label: 'Date', kind: 'date', required: true }, { k: 'note', label: 'Note', full: true, hint: 'Personal money only. Business revenue is never added here for you.' },
    ],
  },
  templates: {
    title: 'template',
    fields: [
      { k: 'name', label: 'Template name', required: true, full: true }, { k: 'kind', label: 'Used for', kind: 'select', options: C.TEMPLATE_KINDS }, { k: 'language', label: 'Language', kind: 'select', options: C.LANGUAGES },
      { k: 'body', label: 'Message', kind: 'textarea', required: true, full: true, hint: 'Filled in for you: {contact} {client} {deal} {founder} {company}' },
    ],
  },
  subjects: { title: 'subject', fields: [{ k: 'name', label: 'Subject', required: true, full: true }, { k: 'target', label: 'What you are aiming for', full: true }, notes] },
  study: {
    title: 'study entry', defaults: () => ({ date: today() }),
    fields: [
      { k: 'title', label: 'Title', required: true, full: true }, { k: 'kind', label: 'Type', kind: 'select', options: C.STUDY_KINDS },
      { k: 'subjectId', label: 'Subject', kind: 'ref', table: 'subjects', rows: (d, v) => d.subjects.filter((x) => !x.archived || x.id === v.subjectId).map((x) => ({ id: x.id, label: x.name })) },
      { k: 'date', label: 'Date', kind: 'date' }, { k: 'time', label: 'Time', kind: 'time' }, { k: 'minutes', label: 'Minutes planned', kind: 'int', nullable: true, show: (v) => v.kind !== 'Exam' },
      { k: 'score', label: 'Result', kind: 'number', nullable: true, show: (v) => v.kind === 'Exam' }, { k: 'outOf', label: 'Out of', kind: 'number', nullable: true, show: (v) => v.kind === 'Exam' },
      { k: 'done', label: 'Done', kind: 'check', full: true }, notes,
    ],
  },
  settings: {
    title: 'company settings',
    fields: [
      { k: 'company', label: 'Company name', required: true }, { k: 'founder', label: 'Founder' },
      { k: 'website', label: 'Website', kind: 'url' }, { k: 'email', label: 'Business email' }, { k: 'phone', label: 'Business phone', kind: 'tel' }, { k: 'address', label: 'Address' },
      { k: 'timezone', label: 'Timezone', required: true, hint: 'Decides when a day starts, such as Asia/Beirut' }, { k: 'currency', label: 'Currency', kind: 'select', options: ['USD', 'EUR', 'GBP'], hint: 'Changes the sign only. Amounts are never converted' }, { k: 'homeCountry', label: 'Home country', hint: 'Clients elsewhere count as international' },
      { k: 'invoicePrefix', label: 'Invoice number prefix' }, { k: 'connectsBudgetCents', label: 'Monthly Connects budget', kind: 'money', hint: 'A plan, not an expense' },
      { k: 'paymentInstructions', label: 'Default payment instructions', kind: 'textarea', full: true, hint: 'Printed on new invoices' },
    ],
  },
};
const GOAL_HINT: Record<string, string> = {
  'Revenue in period': 'Money received between the start date and deadline', 'Best month revenue': 'The highest single month of received revenue',
  'Largest confirmed project': 'The highest agreed price on a confirmed project', 'International client revenue': 'The most received from one client outside your home country',
  'Manual amount': 'You record progress yourself', 'Manual quantity': 'You record progress yourself',
};
export const VEHICLE_FIELDS: FieldDef[] = [
  { k: 'name', label: 'Name' }, { k: 'spec', label: 'Vehicle' }, { k: 'engine', label: 'Engine' }, { k: 'modification', label: 'Possible future modification' },
  { k: 'targetCents', label: 'Target price (estimate)', kind: 'money', hint: 'Your estimate, not a verified market price' },
  { k: 'monthlyPersonalCents', label: 'Personal contribution target per month', kind: 'money' }, { k: 'monthlyFamilyCents', label: 'Family contribution per month (optional)', kind: 'money' },
  { k: 'maintenanceReserveCents', label: 'Maintenance reserve', kind: 'money' }, { k: 'insuranceYearCents', label: 'Insurance per year (estimate)', kind: 'money' }, { k: 'fuelMonthCents', label: 'Fuel per month (estimate)', kind: 'money' },
  { k: 'image', label: 'Vehicle image', kind: 'image', full: true }, { k: 'motivation', label: 'Why this matters', kind: 'textarea', full: true },
];
export const inOneMonth = () => addMonths(today(), 1);
