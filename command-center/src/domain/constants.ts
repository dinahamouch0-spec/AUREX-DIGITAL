/** Fixed vocabularies. Order matters: it is the order shown in the interface. */

export const CLIENT_STATUSES = ['Prospect', 'Contacted', 'Responded', 'Interested', 'Negotiating', 'Active client', 'Completed', 'Inactive', 'Lost'] as const;
export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;

export const DEAL_STAGES = ['New Lead', 'Contacted', 'Replied', 'Interested', 'Proposal Sent', 'Negotiation', 'Agreement Pending', 'Deposit Received', 'Won', 'Lost'] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

/** Planning assumptions, not measured win rates. A deal can override its own. */
export const STAGE_PROBABILITY: Record<DealStage, number> = {
  'New Lead': 5, Contacted: 10, Replied: 20, Interested: 35, 'Proposal Sent': 50,
  Negotiation: 65, 'Agreement Pending': 80, 'Deposit Received': 95, Won: 100, Lost: 0,
};

export const PROJECT_STATUSES = ['Discovery', 'Planning', 'Design', 'Development', 'Testing', 'Client Review', 'Revisions', 'Final Payment', 'Delivered', 'Maintenance'] as const;
export const AGREEMENTS = ['Conditional', 'Confirmed', 'Cancelled'] as const;

export const SERVICE_TYPES = ['Landing page', 'Business website', 'E-commerce', 'Product catalog', 'Web design', 'Maintenance', 'Other', 'Unclassified'] as const;
export const SOURCES = ['Referral', 'Instagram', 'WhatsApp', 'Upwork', 'Website', 'Cold outreach', 'Advertising', 'Other', 'Unclassified'] as const;

export const TXN_TYPES = ['Income', 'Refund', 'Expense', 'Transfer'] as const;
export const TXN_STATUSES = ['Completed', 'Pending', 'Cancelled'] as const;
export const PAYMENT_METHODS = ['Whish Money', 'Cash', 'Bank Transfer', 'Upwork', 'Other'] as const;
export const INCOME_CATEGORIES = ['Deposit', 'Milestone payment', 'Final payment', 'Full payment', 'Maintenance fee', 'Other income'] as const;
export const EXPENSE_CATEGORIES = ['Software subscriptions', 'Domain and hosting', 'Advertising', 'Upwork fees', 'Connects purchase', 'Withdrawal fees', 'Contractors', 'Equipment', 'Other expense'] as const;
export const TXN_CATEGORIES = [...INCOME_CATEGORIES, 'Refund', ...EXPENSE_CATEGORIES, 'Internal transfer'] as const;
export const RECURRENCES = ['None', 'Daily', 'Weekly', 'Monthly', 'Yearly'] as const;

export const INVOICE_STATES = ['Draft', 'Issued', 'Cancelled'] as const;
export const DOC_KINDS = ['Proposal', 'Agreement'] as const;
export const DOC_STATUSES = ['Draft', 'Sent', 'Accepted', 'Declined', 'Archived'] as const;

export const TASK_STATUSES = ['To do', 'In progress', 'Done'] as const;
export const TASK_AREAS = ['Sales', 'Project', 'Administrative', 'Personal'] as const;

export const UPWORK_STATUSES = ['Saved', 'Under Review', 'Submitted', 'Viewed', 'Interview', 'Offer', 'Hired', 'Rejected', 'Archived'] as const;
export const INTERVIEW_STATUSES = ['None', 'Invited', 'Scheduled', 'Completed'] as const;
export const VERIFICATION = ['Unknown', 'Verified', 'Not verified'] as const;

export const PORTFOLIO_KINDS = ['Pending review', 'Client project', 'Design concept', 'Own brand'] as const;
export const PUBLICATION = ['Pending review', 'Live', 'Draft', 'Offline'] as const;
/** Whether the piece is shown on the Upwork profile. Says nothing about who it was made for or who approved it. */
export const UPWORK_PROFILE = ['Not recorded', 'Published', 'Not published'] as const;
export const PERMISSIONS = ['Pending review', 'Granted', 'Not granted', 'Not required'] as const;

export const GOAL_CATEGORIES = ['Revenue', 'Sales', 'Operations', 'Growth', 'Personal'] as const;
export const GOAL_METRICS = ['Revenue in period', 'Best month revenue', 'Largest confirmed project', 'International client revenue', 'Manual amount', 'Manual quantity'] as const;
export const GOAL_STATUSES = ['Active', 'Paused', 'Achieved', 'Abandoned'] as const;

export const SAVINGS_KINDS = ['Personal contribution', 'Family contribution', 'Opening balance', 'Withdrawal'] as const;
export const COMM_CHANNELS = ['WhatsApp', 'Email', 'Phone', 'Instagram', 'Meeting', 'Upwork', 'Other'] as const;

export const SAVINGS_MILESTONES = [250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000].map((d) => d * 100);

/* Added in version 2.0. New lists only: adding a word to a list above would stop version 1 opening the records. */
export const TEMPLATE_KINDS = ['Follow-up', 'Upwork proposal'] as const;
export const LANGUAGES = ['English', 'Arabic'] as const;
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export const STUDY_KINDS = ['Study task', 'Exam', 'Revision'] as const;
export const WORKOUT_STATUSES = ['Planned', 'Done'] as const;
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];
