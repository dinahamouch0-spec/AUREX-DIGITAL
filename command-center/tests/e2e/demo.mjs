/**
 * A fictional workspace for screenshots and upgrade tests. Every name and amount is invented.
 * It uses only the fields version 1 knew, so opening it also proves older backups still load.
 *   node tests/e2e/demo.mjs out.json
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function demo(now = new Date()) {
  const day = (n) => new Date(+now + n * 864e5).toISOString().slice(0, 10), at = (n) => new Date(+now + n * 864e5).toISOString();
  const rec = (id, x, n = -90) => ({ id, createdAt: at(n), updatedAt: at(n), ...x });
  const SITES = ['aurex-digital|AUREX DIGITAL', 'the-next-move|The Next Move by Heba', 'ya7kayti|Ya7kayti', 'cozy-life|COZY LIFE', 'the-beauty-drop|THE BEAUTY DROP', 'nexora|Nexora', 'berberine|Berberine', 'apple-cider-vinegar|Apple Cider Vinegar', 'verdanza|Verdanza', 'demoizelle|Demoizelle'].map((x) => x.split('|'));
  const client = (id, name, o) => rec(id, { code: '', name, dateAdded: day(-90), ...o });
  const pay = (id, n, amountCents, clientId, projectId, o = {}) => rec(id, { type: 'Income', status: 'Completed', date: day(n), amountCents, category: 'Deposit', method: 'Whish Money', clientId, projectId, ...o }, n);
  const cost = (id, n, amountCents, category, description, o = {}) => rec(id, { type: 'Expense', status: 'Completed', date: day(n), amountCents, category, method: 'Other', description, ...o }, n);
  const data = {
    settings: [rec('app', { company: 'AUREX DIGITAL', founder: 'Sample Founder', website: 'https://example.com', timezone: 'Asia/Beirut', homeCountry: 'Lebanon', connectsBudgetCents: 3000, lastBackupAt: at(-2), vehicle: { name: 'Black Beast', spec: '2018 Jeep Grand Cherokee SRT, black on black', engine: '6.4L HEMI V8', modification: 'Borla ATAK exhaust', targetCents: 3500000, monthlyPersonalCents: 40000, monthlyFamilyCents: 10000, motivation: 'Built one honest month at a time.' } })],
    clients: [
      client('cli_1', 'Cedar & Salt Bakery', { code: 'CL-001', contact: 'Sample contact', email: 'hello@example.com', phone: '+961 70 000 001', whatsapp: '+961 70 000 001', country: 'Lebanon', industry: 'Food', source: 'Referral', status: 'Active client', priority: 'High', lastContact: day(-3), nextFollowUp: day(1), notes: 'Prefers messages in the morning.' }),
      client('cli_2', 'Harbor Dental Studio', { code: 'CL-002', country: 'Cyprus', industry: 'Health', source: 'Upwork', status: 'Active client', lastContact: day(-9), nextFollowUp: day(-1) }),
      client('cli_3', 'Northlight Interiors', { code: 'CL-003', country: 'UAE', industry: 'Interior design', source: 'Instagram', status: 'Negotiating', nextFollowUp: day(0), instagram: '@northlight.sample' }),
      client('cli_4', 'بيت الزيتون', { code: 'CL-004', country: 'Lebanon', industry: 'Retail', source: 'WhatsApp', status: 'Interested' }),
      client('cli_5', 'The Extraordinarily Long Named Mediterranean Hospitality & Catering Company', { code: 'CL-005', country: 'Greece', source: 'Website', status: 'Prospect' }),
    ],
    communications: [
      rec('com_1', { clientId: 'cli_1', date: day(-3), channel: 'WhatsApp', direction: 'Inbound', summary: 'Approved the home page and asked for a larger menu photo.' }, -3),
      rec('com_2', { clientId: 'cli_1', date: day(-12), channel: 'Meeting', direction: 'Outbound', summary: 'Walked through the first design together.' }, -12),
      rec('com_3', { clientId: 'cli_2', date: day(-9), channel: 'Email', direction: 'Outbound', summary: 'Sent the preview link for review.' }, -9),
    ],
    deals: [
      rec('dea_1', { clientId: 'cli_3', title: 'Interior portfolio site', service: 'Business website', stage: 'Negotiation', estimatedCents: 85000, priority: 'High', nextAction: 'Send the revised scope', followUp: day(0), expectedClose: day(9) }, -21),
      rec('dea_2', { clientId: 'cli_4', title: 'Online olive oil shop', service: 'E-commerce', stage: 'Proposal Sent', estimatedCents: 120000, followUp: day(3), expectedClose: day(20) }, -14),
      rec('dea_3', { clientId: 'cli_5', title: 'Catering landing page', service: 'Landing page', stage: 'New Lead', estimatedCents: 25000, priority: 'Low' }, -2),
      rec('dea_4', { clientId: 'cli_1', title: 'Bakery website', service: 'Business website', stage: 'Won', estimatedCents: 45000, agreedCents: 45000, closedAt: day(-40), projectId: 'pro_1' }, -60),
      rec('dea_5', { clientId: 'cli_2', title: 'Second location page', service: 'Landing page', stage: 'Contacted', estimatedCents: 18000, followUp: day(-2) }, -34),
    ],
    projects: [
      rec('pro_1', { name: 'Bakery website', clientId: 'cli_1', service: 'Business website', agreedCents: 45000, agreement: 'Confirmed', status: 'Client Review', priority: 'High', progress: 80, startDate: day(-40), deadline: day(5), revisionsAllowed: 2, revisions: [{ id: 'v1', date: day(-6), note: 'Warmer hero photo' }], previewUrl: 'https://example.com/preview', deliverables: [{ id: 'a', title: 'Home page', done: true }, { id: 'b', title: 'Menu page', done: true }, { id: 'c', title: 'Contact and map', done: false }], milestones: [{ id: 'm1', title: 'Design approved', date: day(-20), done: true }, { id: 'm2', title: 'Client review', date: day(2), done: false }, { id: 'm3', title: 'Launch', date: day(5), done: false }], paymentSchedule: [{ id: 's1', label: 'Deposit', amountCents: 20000, dueDate: day(-40) }, { id: 's2', label: 'Final payment', amountCents: 25000, dueDate: day(5) }] }),
      rec('pro_2', { name: 'Dental clinic site', clientId: 'cli_2', service: 'Business website', agreedCents: 60000, agreement: 'Confirmed', status: 'Development', progress: 45, startDate: day(-18), deadline: day(16), revisionsAllowed: 3 }),
      rec('pro_3', { name: 'Brand landing page', clientId: 'cli_3', service: 'Landing page', agreedCents: 20000, agreement: 'Conditional', status: 'Discovery', progress: 5 }),
    ],
    tasks: [
      rec('tas_1', { title: 'Export the menu photos in WebP', area: 'Project', priority: 'High', dueDate: day(0), projectId: 'pro_1', clientId: 'cli_1' }),
      rec('tas_2', { title: 'Send Northlight the revised scope', area: 'Sales', priority: 'Urgent', dueDate: day(0), clientId: 'cli_3' }),
      rec('tas_3', { title: 'Connect the clinic booking form', area: 'Project', priority: 'Medium', dueDate: day(-1), projectId: 'pro_2' }),
      rec('tas_4', { title: 'Weekly backup', area: 'Administrative', dueDate: day(4), recurrence: 'Weekly' }),
      rec('tas_5', { title: 'Set up the staging site', area: 'Project', status: 'Done', completedAt: day(0), dueDate: day(-2), projectId: 'pro_2' }),
    ],
    events: [rec('eve_1', { title: 'Review call with Cedar & Salt', date: day(0), time: '16:30', clientId: 'cli_1', projectId: 'pro_1' })],
    transactions: [
      pay('tra_1', -40, 20000, 'cli_1', 'pro_1'), pay('tra_2', -18, 30000, 'cli_2', 'pro_2', { method: 'Upwork', upworkJobId: 'upw_1' }), pay('tra_3', -75, 35000, 'cli_2', '', { category: 'Full payment', method: 'Bank Transfer', description: 'Logo and landing page' }),
      pay('tra_4', -110, 22000, 'cli_1', '', { category: 'Full payment', method: 'Cash', description: 'Menu design' }), pay('tra_9', -2, 12000, 'cli_1', '', { category: 'Maintenance fee', description: 'Quarterly maintenance' }),
      cost('tra_5', -70, 1200, 'Domain and hosting', 'Hosting', { recurrence: 'Monthly' }), cost('tra_6', -5, 1500, 'Software subscriptions', 'Design tool', { recurrence: 'Monthly' }), cost('tra_7', -30, 900, 'Connects purchase', '60 Upwork Connects', { method: 'Upwork', connectsId: 'con_1' }), cost('tra_8', -18, 3000, 'Upwork fees', 'Service fee', { method: 'Upwork', upworkJobId: 'upw_1' }),
    ],
    invoices: [rec('inv_1', { number: 'SAMPLE-0001', clientId: 'cli_2', projectId: 'pro_2', state: 'Issued', issueDate: day(-18), dueDate: day(12), items: [{ id: 'i1', description: 'Clinic website, second half', quantity: 1, unitCents: 30000 }], discountCents: 0, taxPercent: 0, paymentInstructions: 'Bank transfer. Quote the invoice number.' }, -18)],
    documents: [rec('doc_tpl_proposal', { kind: 'Proposal', title: 'Website proposal', isTemplate: true, sections: [{ id: 's1', heading: 'Project scope', body: 'AUREX DIGITAL will design and build [describe the website] for [client].' }] })],
    upworkJobs: [
      rec('upw_1', { title: 'Dental clinic website', clientCountry: 'Cyprus', budgetCents: 60000, proposedCents: 60000, paymentVerified: 'Verified', hireRate: 82, clientRating: 4.9, proposalsCount: 12, connectsRequired: 12, connectsSpent: 12, status: 'Hired', wasViewed: true, contractCents: 60000, relevance: 5, complexity: 3, submittedAt: day(-24) }),
      rec('upw_2', { title: 'Landing page for a fitness app', clientCountry: 'Canada', budgetCents: 30000, paymentVerified: 'Verified', hireRate: 55, clientRating: 4.6, proposalsCount: 28, connectsRequired: 14, relevance: 4, complexity: 2, status: 'Saved' }),
      rec('upw_3', { title: 'Shopify theme fixes', clientCountry: 'UK', budgetCents: 15000, paymentVerified: 'Not verified', proposalsCount: 44, connectsRequired: 10, connectsSpent: 10, relevance: 2, complexity: 4, status: 'Submitted', submittedAt: day(-4) }),
    ],
    connects: [rec('con_1', { kind: 'Purchase', date: day(-30), count: 60, costCents: 900 })],
    portfolio: SITES.map(([slug, name]) => rec(`por_${slug}`, { name, url: 'https://example.com', thumbnail: `portfolio/${slug}.jpg`, upworkProfile: 'Published', ...(slug === 'aurex-digital' ? { kind: 'Own brand' } : {}) })),
    goals: [rec('goa_1', { name: 'Annual revenue', metric: 'Revenue in period', target: 1000000, startDate: `${day(-120).slice(0, 4)}-01-01`, deadline: `${day(0).slice(0, 4)}-12-31`, isAnnualTarget: true })],
    savings: [rec('sav_1', { kind: 'Opening balance', date: day(-120), amountCents: 60000 }, -120), rec('sav_2', { kind: 'Personal contribution', date: day(-70), amountCents: 35000 }, -70), rec('sav_3', { kind: 'Family contribution', date: day(-45), amountCents: 10000 }, -45), rec('sav_4', { kind: 'Personal contribution', date: day(-8), amountCents: 40000 }, -8)],
    reviews: [rec('rev_1', { date: day(-1), wins: 'Clinic staging site is up.', blockers: 'Waiting for photos.', tomorrow: 'Send the revised scope.', energy: 4, closed: true }, -1)],
    activity: [rec('act_1', { action: 'created', entity: 'transactions', message: 'Transaction added: Quarterly maintenance', clientId: 'cli_1' }, -2), rec('act_2', { action: 'moved', entity: 'deals', message: 'Interior portfolio site: Proposal Sent to Negotiation', clientId: 'cli_3' }, -4)],
  };
  return { app: 'aurex-command-center', schemaVersion: 2, exportedAt: now.toISOString(), data };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(process.argv[2], JSON.stringify(demo()));

/** The same workspace with the sections version 2.0 added, and enough records to strain the lists. */
export function full(now = new Date(), many = 0) {
  const file = demo(now), d = file.data, day = (n) => new Date(+now + n * 864e5).toISOString().slice(0, 10), at = now.toISOString();
  const rec = (id, x) => ({ id, createdAt: at, updatedAt: at, ...x }), sets = (...xs) => xs.map(([reps, weightKg], i) => ({ id: `s${i}`, reps, weightKg }));
  d.settings[0].personal = { enabled: true, week: ['Push', 'Pull', 'Rest', 'Legs', 'Push', 'Pull', 'Rest'], daily: [{ id: 'h1', title: 'Read for 20 minutes' }] };
  d.settings[0].planTemplate = [{ id: 't1', time: '09:00', text: 'Deep work' }];
  d.days = [0, 1, 3].map((n) => rec(`day_${day(-n)}`, { date: day(-n), prayers: { fajr: true, dhuhr: n > 0 }, sleepMinutes: 430, weightKg: 78, reflection: n ? 'Finish one thing.' : '' }));
  d.subjects = [rec('sub_1', { name: 'Mathematics', target: 'Above 85' })];
  d.study = [rec('stu_1', { subjectId: 'sub_1', kind: 'Exam', title: 'Calculus midterm', date: day(6) }), rec('stu_2', { subjectId: 'sub_1', kind: 'Exam', title: 'Quiz', date: day(-8), score: 17, outOf: 20, done: true })];
  d.workouts = [rec('wor_1', { date: day(-1), name: 'Push', status: 'Done', exercises: [{ id: 'e1', name: 'Bench press', sets: sets([8, 60], [6, 65]) }] })];
  d.templates = [rec('tpl_1', { kind: 'Follow-up', language: 'Arabic', name: 'متابعة', body: 'مرحباً {client}' })];
  const long = 'An Unusually Long Business Name That Keeps Going Without Stopping & Partners International';
  for (let i = 0; i < many; i++) {
    d.clients.push(rec(`cli_x${i}`, { name: `${i % 7 ? 'Client' : long} ${i}`, dateAdded: day(-i % 300), tags: i % 5 ? [] : ['retail', 'repeat'], nextFollowUp: i % 9 ? '' : day(i % 20 - 10) }));
    d.transactions.push(rec(`txn_x${i}`, { type: i % 3 ? 'Income' : 'Expense', status: 'Completed', date: day(-i % 700), amountCents: 100 + i * 37, category: i % 3 ? 'Deposit' : 'Other expense', method: 'Cash', clientId: `cli_x${i}`, description: i % 11 ? '' : long }));
    d.tasks.push(rec(`tas_x${i}`, { title: `${i % 13 ? 'Task' : long} ${i}`, dueDate: day(i % 60 - 20) }));
    if (i % 3 === 0) d.deals.push(rec(`dea_x${i}`, { title: `${i % 21 ? 'Deal' : long} ${i}`, clientId: `cli_x${i}`, stage: ['New Lead', 'Contacted', 'Interested', 'Negotiation'][i % 4], estimatedCents: 123456789 }));
    if (i % 5 === 0) d.projects.push(rec(`pro_x${i}`, { name: `${i % 35 ? 'Project' : long} ${i}`, clientId: `cli_x${i}`, agreedCents: 9999999, agreement: 'Confirmed' }));
  }
  return file;
}

