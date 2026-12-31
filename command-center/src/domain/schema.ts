/**
 * The data model. Every record type is a Zod schema; TypeScript types, defaults,
 * form validation and backup-import validation all derive from this one file.
 *
 * Money is always an integer number of cents. Dates are 'YYYY-MM-DD' strings in
 * the business timezone; timestamps are ISO strings.
 */
import { z } from 'zod';
import * as C from './constants';

// Validate without generated code, so a strict Content-Security-Policy can be used.
z.config({ jitless: true });

export const SCHEMA_VERSION = 2;

const id = z.string().min(1).max(80);
const ref = z.string().max(80).default('');
const text = z.string().max(20000).default('');
const day = z.string().refine((s) => s === '' || isRealDay(s), 'Not a valid date').default('');
const cents = z.number().int().min(-1e12).max(1e12);
const money = cents.min(0).default(0);
const optMoney = cents.min(0).nullable().default(null);
const pct = z.number().min(0).max(100);
const image = z.string().max(6_000_000).refine((s) => s === '' || /^data:image\/(png|jpeg|webp|gif);base64,/.test(s) || /^portfolio\/[\w.-]+$/.test(s), 'Unsupported image').default('');
export const url = z.string().max(2000).refine((s) => s === '' || isHttpUrl(s), 'Enter a full address starting with https://').default('');

export function isRealDay(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
export function isHttpUrl(s: string) {
  try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; }
}

const base = { id, createdAt: z.string(), updatedAt: z.string() };

export const clientSchema = z.object({
  ...base,
  code: z.string().max(20).default(''),
  name: z.string().trim().min(1, 'Business name is required').max(200),
  contact: text, email: z.union([z.literal(''), z.email('Enter a valid email address')]).default(''),
  phone: text, whatsapp: text, instagram: text, website: url, country: text, industry: text,
  source: z.enum(C.SOURCES).default('Unclassified'),
  status: z.enum(C.CLIENT_STATUSES).default('Prospect'),
  priority: z.enum(C.PRIORITIES).default('Medium'),
  dateAdded: day, lastContact: day, nextFollowUp: day,
  lifetimeValueCents: optMoney,
  notes: text, archived: z.boolean().default(false),
});

export const communicationSchema = z.object({
  ...base, clientId: id, date: day,
  channel: z.enum(C.COMM_CHANNELS).default('WhatsApp'),
  direction: z.enum(['Outbound', 'Inbound']).default('Outbound'),
  summary: z.string().trim().min(1, 'Describe what was said').max(20000),
});

export const dealSchema = z.object({
  ...base, clientId: ref,
  title: z.string().trim().min(1, 'Deal title is required').max(200),
  service: z.enum(C.SERVICE_TYPES).default('Unclassified'),
  stage: z.enum(C.DEAL_STAGES).default('New Lead'),
  estimatedCents: money, agreedCents: optMoney,
  probability: pct.nullable().default(null),
  expectedClose: day, closedAt: day,
  source: z.enum(C.SOURCES).default('Unclassified'),
  priority: z.enum(C.PRIORITIES).default('Medium'),
  nextAction: text, followUp: day, notes: text, lossReason: text, projectId: ref,
});

const checkItem = z.object({ id, title: z.string().max(500), done: z.boolean().default(false) });
const milestone = z.object({ id, title: z.string().max(500), date: day, done: z.boolean().default(false) });
const scheduleItem = z.object({ id, label: z.string().max(300), amountCents: money, dueDate: day });

export const projectSchema = z.object({
  ...base,
  name: z.string().trim().min(1, 'Project name is required').max(200),
  clientId: ref, service: z.enum(C.SERVICE_TYPES).default('Unclassified'),
  description: text, startDate: day, deadline: day, completedAt: day,
  agreedCents: money,
  agreement: z.enum(C.AGREEMENTS).default('Conditional'),
  status: z.enum(C.PROJECT_STATUSES).default('Discovery'),
  statusNote: text,
  priority: z.enum(C.PRIORITIES).default('Medium'),
  progress: pct.default(0),
  deliverables: z.array(checkItem).default([]),
  milestones: z.array(milestone).default([]),
  deliveryChecklist: z.array(checkItem).default([]),
  paymentSchedule: z.array(scheduleItem).default([]),
  revisionsAllowed: z.number().int().min(0).max(999).default(0),
  revisions: z.array(z.object({ id, date: day, note: z.string().max(5000) })).default([]),
  previewUrl: url, finalUrl: url, notes: text, archived: z.boolean().default(false),
});

export const taskSchema = z.object({
  ...base,
  title: z.string().trim().min(1, 'Task title is required').max(300),
  area: z.enum(C.TASK_AREAS).default('Administrative'),
  status: z.enum(C.TASK_STATUSES).default('To do'),
  priority: z.enum(C.PRIORITIES).default('Medium'),
  dueDate: day, completedAt: day,
  recurrence: z.enum(C.RECURRENCES).default('None'),
  nextTaskId: ref,
  clientId: ref, projectId: ref, dealId: ref, notes: text,
});

export const eventSchema = z.object({
  ...base,
  title: z.string().trim().min(1, 'Event title is required').max(300),
  date: day.refine((s) => s !== '', 'Date is required'),
  time: z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM').default(''),
  clientId: ref, projectId: ref, notes: text,
});

export const transactionSchema = z.object({
  ...base,
  type: z.enum(C.TXN_TYPES),
  status: z.enum(C.TXN_STATUSES).default('Completed'),
  date: day.refine((s) => s !== '', 'Date is required'),
  amountCents: cents.positive('Amount must be greater than zero'),
  category: z.enum(C.TXN_CATEGORIES),
  method: z.enum(C.PAYMENT_METHODS).default('Other'),
  description: text,
  clientId: ref, projectId: ref, invoiceId: ref, upworkJobId: ref, connectsId: ref,
  recurrence: z.enum(C.RECURRENCES).default('None'),
  fromAccount: text, toAccount: text,
});

export const invoiceItemSchema = z.object({
  id, description: z.string().max(1000),
  quantity: z.number().positive('Quantity must be above zero').max(1e6),
  unitCents: cents.min(0),
});
export const invoiceSchema = z.object({
  ...base,
  number: z.string().trim().min(1, 'Invoice number is required').max(60),
  clientId: ref, projectId: ref,
  state: z.enum(C.INVOICE_STATES).default('Draft'),
  issueDate: day, dueDate: day,
  items: z.array(invoiceItemSchema).default([]),
  discountCents: money, taxPercent: pct.default(0),
  paymentInstructions: text, notes: text,
});

export const documentSchema = z.object({
  ...base,
  kind: z.enum(C.DOC_KINDS), number: z.string().max(60).default(''),
  title: z.string().trim().min(1, 'Title is required').max(200),
  status: z.enum(C.DOC_STATUSES).default('Draft'),
  isTemplate: z.boolean().default(false),
  clientId: ref, dealId: ref, projectId: ref,
  date: day, validUntil: day,
  priceCents: money, depositCents: money,
  sections: z.array(z.object({ id, heading: z.string().max(200), body: z.string().max(20000) })).default([]),
});

export const upworkJobSchema = z.object({
  ...base,
  title: z.string().trim().min(1, 'Job title is required').max(300),
  jobUrl: url, clientCountry: text,
  budgetCents: optMoney, proposedCents: optMoney,
  paymentVerified: z.enum(C.VERIFICATION).default('Unknown'),
  hireRate: pct.nullable().default(null),
  clientRating: z.number().min(0).max(5).nullable().default(null),
  proposalsCount: z.number().int().min(0).nullable().default(null),
  connectsRequired: z.number().int().min(0).nullable().default(null),
  connectsSpent: z.number().int().min(0).default(0),
  submittedAt: day, coverLetter: text,
  status: z.enum(C.UPWORK_STATUSES).default('Saved'),
  wasViewed: z.boolean().default(false),
  interview: z.enum(C.INTERVIEW_STATUSES).default('None'),
  outcome: text, contractCents: optMoney,
  relevance: z.number().int().min(1).max(5).nullable().default(null),
  complexity: z.number().int().min(1).max(5).nullable().default(null),
  notes: text,
});

export const connectsSchema = z.object({
  ...base, kind: z.enum(['Purchase', 'Adjustment']).default('Purchase'),
  date: day, count: z.number().int().min(-1e6).max(1e6),
  costCents: money, notes: text,
});

export const portfolioSchema = z.object({
  ...base,
  name: z.string().trim().min(1, 'Name is required').max(200),
  url, thumbnail: image, screenshots: z.array(image).max(12).default([]),
  industry: text, service: z.enum(C.SERVICE_TYPES).default('Unclassified'),
  description: text, technologies: text,
  kind: z.enum(C.PORTFOLIO_KINDS).default('Pending review'),
  publication: z.enum(C.PUBLICATION).default('Pending review'),
  upworkProfile: z.enum(C.UPWORK_PROFILE).default('Not recorded'),
  permission: z.enum(C.PERMISSIONS).default('Pending review'),
  featured: z.boolean().default(false),
});

export const goalSchema = z.object({
  ...base,
  name: z.string().trim().min(1, 'Goal name is required').max(200),
  category: z.enum(C.GOAL_CATEGORIES).default('Revenue'),
  metric: z.enum(C.GOAL_METRICS).default('Manual quantity'),
  /** Cents for money metrics, a plain count for 'Manual quantity'. */
  target: z.number().int().positive('Target must be above zero').max(1e12),
  startDate: day, deadline: day,
  milestones: z.array(checkItem).default([]),
  /** Progress entries for manual goals. Financial goals are calculated instead. */
  history: z.array(z.object({ id, date: day, value: z.number().int(), note: z.string().max(2000).default('') })).default([]),
  status: z.enum(C.GOAL_STATUSES).default('Active'),
  isAnnualTarget: z.boolean().default(false),
  notes: text,
});

export const savingSchema = z.object({
  ...base, kind: z.enum(C.SAVINGS_KINDS).default('Personal contribution'),
  date: day.refine((s) => s !== '', 'Date is required'),
  amountCents: cents.positive('Amount must be greater than zero'),
  note: text,
});

export const reviewSchema = z.object({
  ...base, date: day,
  priorityTaskIds: z.array(id).max(3).default([]),
  wins: text, blockers: text, tomorrow: text,
  energy: z.number().int().min(1).max(5).nullable().default(null),
  closed: z.boolean().default(false),
});

export const activitySchema = z.object({
  ...base, action: z.string().max(60), entity: z.string().max(40), entityId: ref,
  message: z.string().max(500), clientId: ref, projectId: ref,
});

export const vehicleSchema = z.object({
  name: z.string().max(200).default('Black Beast'),
  spec: z.string().max(300).default(''),
  engine: z.string().max(200).default(''),
  modification: z.string().max(300).default(''),
  image,
  targetCents: money,
  monthlyPersonalCents: money, monthlyFamilyCents: money,
  incomeScenarios: z.array(z.object({ id, label: z.string().max(100), incomeCents: money, savePercent: pct })).max(6).default([]),
  maintenanceReserveCents: money, insuranceYearCents: money, fuelMonthCents: money,
  motivation: text,
}).prefault({});

export const settingsSchema = z.object({
  ...base,
  company: z.string().trim().min(1, 'Company name is required').max(200).default('AUREX DIGITAL'),
  founder: text, website: url, email: text, phone: text, address: text,
  currency: z.string().length(3).default('USD'),
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } }, 'Unknown timezone').default('Asia/Beirut'),
  homeCountry: text,
  invoicePrefix: z.string().max(20).default('AUR'),
  paymentInstructions: text,
  connectsBudgetCents: money,
  lastBackupAt: z.string().default(''),
  vehicle: vehicleSchema,
});

export const SCHEMAS = {
  clients: clientSchema, communications: communicationSchema, deals: dealSchema, projects: projectSchema,
  tasks: taskSchema, events: eventSchema, transactions: transactionSchema, invoices: invoiceSchema,
  documents: documentSchema, upworkJobs: upworkJobSchema, connects: connectsSchema, portfolio: portfolioSchema,
  goals: goalSchema, savings: savingSchema, reviews: reviewSchema, activity: activitySchema, settings: settingsSchema,
} as const;

export type TableName = keyof typeof SCHEMAS;
export const TABLES = Object.keys(SCHEMAS) as TableName[];
export type RecordOf<T extends TableName> = z.infer<(typeof SCHEMAS)[T]>;
export type Data = { [T in TableName]: RecordOf<T>[] };

export type Client = RecordOf<'clients'>;
export type Communication = RecordOf<'communications'>;
export type Deal = RecordOf<'deals'>;
export type Project = RecordOf<'projects'>;
export type Task = RecordOf<'tasks'>;
export type CalEvent = RecordOf<'events'>;
export type Transaction = RecordOf<'transactions'>;
export type Invoice = RecordOf<'invoices'>;
export type BizDocument = RecordOf<'documents'>;
export type UpworkJob = RecordOf<'upworkJobs'>;
export type ConnectsEntry = RecordOf<'connects'>;
export type PortfolioItem = RecordOf<'portfolio'>;
export type Goal = RecordOf<'goals'>;
export type Saving = RecordOf<'savings'>;
export type Review = RecordOf<'reviews'>;
export type Activity = RecordOf<'activity'>;
export type Settings = RecordOf<'settings'>;
export type Vehicle = Settings['vehicle'];

export function emptyData(): Data {
  return Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Data;
}

export function newId(prefix = 'r') {
  // getRandomValues, unlike randomUUID, also works when a phone opens the app over plain http on a home network.
  return `${prefix}_${[...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/** Build a complete, valid record: defaults filled, id and timestamps stamped. */
export function make<T extends TableName>(table: T, values: Partial<RecordOf<T>> & Record<string, unknown>): RecordOf<T> {
  const now = new Date().toISOString();
  return SCHEMAS[table].parse({ id: newId(table.slice(0, 3)), createdAt: now, updatedAt: now, ...values }) as RecordOf<T>;
}
