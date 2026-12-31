import { beforeEach, describe, expect, it } from 'vitest';
import { DexieRepository } from '@/data/repository';
import { commit, getData, loadApp, restoreBackup, resetWorkspace, setRepository, startWorkspace, useApp } from '@/data/store';
import { deletionImpact, moveDeal, projectFromDeal, remove, save, toggleTask, ValidationError } from '@/data/actions';
import { parseBackup, serialize } from '@/data/backup';
import { parseCsv, readClientsCsv, toCsv, CLIENT_COLUMNS } from '@/data/csv';
import { migrate } from '@/data/migrations';
import { publicSeed } from '@/data/seed';
import { invoiceView, projectMoney, totals } from '@/domain/finance';
import { savingsBalance } from '@/domain/savings';
import { make } from '@/domain/schema';

let n = 0;
let repo: DexieRepository;
beforeEach(async () => { repo = new DexieRepository(`t${n++}`); setRepository(repo); await startWorkspace(publicSeed()); });

const errorsOf = async (p: Promise<unknown>) => { try { await p; } catch (e) { return (e as ValidationError).errors; } throw new Error('expected a validation error'); };
const pay = (v: object) => save('transactions', { type: 'Income', date: '2027-03-15', category: 'Deposit', ...v } as never);

async function invoiced() {
  const { record: client } = await save('clients', { name: 'Test client' });
  const { record: deal } = await save('deals', { title: 'Test site', clientId: client.id, estimatedCents: 5000 });
  const project = await projectFromDeal(deal);
  const { record: invoice } = await save('invoices', { number: 'T-1', clientId: client.id, projectId: project.id, state: 'Issued', issueDate: '2027-03-15', items: [{ id: '1', description: 'Site', quantity: 1, unitCents: 5000 }] });
  return { client, deal: getData().deals[0], project, invoice };
}

describe('acceptance workflow', () => {
  it('moves money exactly once from invoice to revenue, and never into savings', async () => {
    await save('savings', { kind: 'Opening balance', date: '2027-03-01', amountCents: 30000 });
    const { deal, project, invoice } = await invoiced();
    for (const s of ['Contacted', 'Agreement Pending', 'Deposit Received'] as const) await moveDeal(getData().deals[0], s);
    expect(totals(getData().transactions).revenue).toBe(0);
    await moveDeal(getData().deals.find((x) => x.id === deal.id)!, 'Won');
    expect(getData().projects[0].agreement).toBe('Confirmed');
    expect(totals(getData().transactions).revenue).toBe(0);

    const { record } = await pay({ amountCents: 2500, invoiceId: invoice.id });
    expect(record).toMatchObject({ projectId: project.id, clientId: invoice.clientId });
    expect(totals(getData().transactions).revenue).toBe(2500);
    expect(invoiceView(getData().invoices[0], getData().transactions)).toMatchObject({ balance: 2500, status: 'Partially Paid' });
    await pay({ amountCents: 2500, invoiceId: invoice.id, category: 'Final payment' });
    expect(totals(getData().transactions).revenue).toBe(5000);
    expect(projectMoney(getData().projects[0], getData().transactions).outstanding).toBe(0);
    await save('transactions', { type: 'Expense', category: 'Domain and hosting', date: '2027-03-15', amountCents: 1000 });
    expect(totals(getData().transactions).profit).toBe(4000);
    expect(savingsBalance(getData().savings)).toBe(30000);
    await save('savings', { date: '2027-03-15', amountCents: 2000 });
    expect(savingsBalance(getData().savings)).toBe(32000);
    expect(totals(getData().transactions)).toMatchObject({ revenue: 5000, profit: 4000 });

    const before = getData();
    await loadApp();
    expect(getData().transactions).toHaveLength(3);
    const text = serialize(before);
    await resetWorkspace();
    expect(useApp.getState().status).toBe('setup');
    await restoreBackup(text);
    expect(getData()).toEqual(before);
  });
});

describe('rules', () => {
  it('refuses overpayment, bad refunds and payments on drafts', async () => {
    const { invoice } = await invoiced();
    expect(await errorsOf(pay({ amountCents: 5001, invoiceId: invoice.id }))).toHaveProperty('amountCents');
    expect(await errorsOf(save('transactions', { type: 'Refund', date: '2027-03-15', amountCents: 100, invoiceId: invoice.id }))).toHaveProperty('amountCents');
    await pay({ amountCents: 2500, invoiceId: invoice.id });
    expect(await errorsOf(save('invoices', { ...invoice, state: 'Draft' }))).toHaveProperty('state');
    expect(await errorsOf(save('invoices', { ...invoice, id: 'other' }))).toHaveProperty('number');
    expect(await errorsOf(save('transactions', { type: 'Income', category: 'Deposit', date: '2027-02-31', amountCents: 5 }))).toHaveProperty('date');
    expect(await errorsOf(save('clients', { name: '  ' }))).toHaveProperty('name');
  });
  it('keeps one expense per Connects purchase', async () => {
    const { record } = await save('connects', { kind: 'Purchase', count: 60, costCents: 1000, date: '2027-03-15' });
    expect(totals(getData().transactions).expenses).toBe(1000);
    await save('connects', { ...record, costCents: 900 });
    expect(getData().transactions).toHaveLength(1);
    expect(totals(getData().transactions).expenses).toBe(900);
    await remove('transactions', getData().transactions[0].id);
    expect(getData().connects).toHaveLength(0);
  });
});

describe('deletion and undo', () => {
  it('protects financial history, unlinks the rest, and can be undone', async () => {
    const { client, deal, invoice } = await invoiced();
    expect(deletionImpact('clients', client.id).blocked).toBeTruthy();
    await expect(remove('clients', client.id)).rejects.toThrow();
    await remove('invoices', invoice.id);
    const undo = await remove('clients', client.id);
    expect(getData().deals[0].clientId).toBe('');
    await undo();
    expect(getData().clients).toHaveLength(1);
    expect(getData().deals.find((x) => x.id === deal.id)!.clientId).toBe(client.id);
  });
  it('toggles recurring tasks without leaving duplicates', async () => {
    await save('tasks', { title: 'Weekly', dueDate: '2027-03-15', recurrence: 'Weekly' });
    await toggleTask(getData().tasks[0]);
    expect(getData().tasks.map((t) => [t.status, t.dueDate])).toEqual([['Done', '2027-03-15'], ['To do', '2027-03-22']]);
    await toggleTask(getData().tasks[0]);
    expect(getData().tasks).toHaveLength(1);
  });
  it('shows nothing that was not stored', async () => {
    const t = make('tasks', { title: 'x' });
    const apply = repo.apply.bind(repo);
    repo.apply = async () => { throw new Error('disk full'); };
    await expect(commit({ put: { tasks: [t] } })).rejects.toThrow('disk full');
    expect(getData().tasks).toHaveLength(0);
    expect(useApp.getState().saveError).toBe('disk full');
    repo.apply = apply;
    await commit({ put: { tasks: [t] } });
    expect(useApp.getState().saveError).toBe('');
  });
});

describe('backup', () => {
  const file = (f: (j: any) => void) => { const j = JSON.parse(serialize(publicSeed())); f(j); return parseBackup(JSON.stringify(j)); };
  it('rejects anything malformed', () => {
    expect(parseBackup('{').ok).toBe(false);
    expect(parseBackup('{"app":"other"}').ok).toBe(false);
    expect(file((j) => { j.schemaVersion = 99; }).errors[0]).toMatch(/newer/);
    expect(file((j) => { j.data.portfolio.push(j.data.portfolio[0]); }).errors[0]).toMatch(/duplicate ID/);
    expect(file((j) => { j.data.portfolio[0].url = 'javascript:alert(1)'; }).ok).toBe(false);
    expect(file((j) => { j.data.settings = []; }).ok).toBe(false);
    expect(file((j) => { j.data.transactions.push({ id: 'a', createdAt: '', updatedAt: '', type: 'Income', category: 'Deposit', date: '2027-01-01', amountCents: 10.5 }); }).ok).toBe(false);
  });
  it('accepts a valid file and warns about dangling links', () => {
    expect(file(() => {}).ok).toBe(true);
    const p = file((j) => { j.data.deals.push(make('deals', { title: 'x', clientId: 'gone' })); });
    expect([p.ok, p.warnings.length]).toEqual([true, 1]);
  });
  it('upgrades a version 1 backup: Upwork status is added, the other classifications are untouched', () => {
    const j = JSON.parse(serialize(publicSeed())); j.schemaVersion = 1;
    j.data.portfolio.forEach((p: Record<string, unknown>) => delete p.upworkProfile);
    j.data.portfolio.push({ ...j.data.portfolio[1], id: 'por_mine', name: 'Added by hand' });
    const out = parseBackup(JSON.stringify(j)).data!.portfolio;
    expect(out.filter((p) => p.upworkProfile === 'Published')).toHaveLength(10);
    expect(out.find((p) => p.id === 'por_mine')!.upworkProfile).toBe('Not recorded');
    expect(out.every((p) => p.permission === 'Pending review')).toBe(true);
    expect(out.filter((p) => p.kind !== 'Pending review').map((p) => p.name)).toEqual(['AUREX DIGITAL']);
  });
  it('runs migrations in order and fails loudly on a gap', () => {
    const steps = { 1: (d: any) => ({ ...d, a: ['1'] }), 2: (d: any) => ({ ...d, a: [...d.a, '2'] }) };
    expect(migrate({}, 1, steps, 3).a).toEqual(['1', '2']);
    expect(() => migrate({}, 1, {}, 2)).toThrow();
  });
});

describe('csv', () => {
  it('round-trips quotes, newlines, Arabic and formula-like text', () => {
    const c = make('clients', { name: 'A "B", C', phone: '+9611234567', notes: '=1+1\nline', contact: 'أحمد', dateAdded: '2027-01-01' });
    const [r] = readClientsCsv(toCsv([c], CLIENT_COLUMNS), []);
    expect(r.client).toMatchObject({ name: c.name, phone: c.phone, notes: c.notes, contact: c.contact, dateAdded: c.dateAdded });
    expect(toCsv([c], CLIENT_COLUMNS)).toContain("'=1+1");
  });
  it('flags bad rows and duplicates', () => {
    const rows = readClientsCsv('Business name,Email,Status\nA,a@a.co,Prospect\na,,\nB,nope,\nC,,Weird\n', []);
    expect(rows.map((r) => [!!r.error, !!r.duplicateOf])).toEqual([[false, false], [false, true], [true, false], [true, false]]);
    expect(parseCsv('a,b\r\n"x\ny",2')).toEqual([['a', 'b'], ['x\ny', '2']]);
  });
});
