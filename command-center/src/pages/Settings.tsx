import { lazy, Suspense, useEffect, useState } from 'react';
import { isCloud } from '@/cloud/config';
import { Download, FileUp, HardDrive, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { commit, getData, getRepository, resetWorkspace, restoreBackup, useData, useSettings } from '@/data/store';
import { save } from '@/data/actions';
import { parseBackup, serialize, type Parsed } from '@/data/backup';
import type { Snapshot } from '@/data/repository';
import { SCHEMA_VERSION } from '@/domain/schema';
import { fmtStamp, today } from '@/domain/dates';
import { FORMS } from '@/entities/fields';
import { FieldForm } from '@/entities/FieldForm';
import { act, download, pickFile } from '@/lib/files';
import { askConfirm, setPrefs, useUi } from '@/ui/state';
import { Button, Card, Dl, Modal, Notice, Tabs } from '@/ui/kit';

const AccountCard = isCloud ? lazy(() => import('@/cloud/AccountCard')) : () => null;
const LIST = { clients: 'Clients', deals: 'Deals', projects: 'Projects', tasks: 'Tasks', transactions: 'Transactions', invoices: 'Invoices', documents: 'Documents', upworkJobs: 'Upwork jobs', portfolio: 'Portfolio items', goals: 'Goals', savings: 'Savings entries' } as const;
export async function exportBackup() {
  const s = getData().settings[0];
  await commit({ put: { settings: [{ ...s, lastBackupAt: new Date().toISOString() }] } });
  download(`aurex-backup-${today()}.json`, serialize(getData()));
}
export default function Settings() {
  const d = useData();
  const s = useSettings();
  const theme = useUi((x) => x.theme);
  const [pending, setPending] = useState<{ text: string; p: Parsed; name: string } | null>(null);
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [store, setStore] = useState<{ used: string; safe: boolean | null }>({ used: '', safe: null });
  useEffect(() => {
    void getRepository().listSnapshots().then(setSnaps);
    void navigator.storage?.estimate?.().then(async (e) => setStore({ used: `${((e.usage ?? 0) / 1e6).toFixed(1)} MB`, safe: (await navigator.storage.persisted?.()) ?? null })).catch(() => {});
  }, [d]);
  const review = (text: string, name: string) => setPending({ text, name, p: parseBackup(text) });
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Card title="Company"><FieldForm key={s.updatedAt} id="company" fields={FORMS.settings!.fields} initial={s} onSubmit={async (v) => { await save('settings', v); toast.success('Settings saved'); }} /><Button className="mt-4" variant="primary" type="submit" form="company">Save settings</Button></Card>
      <Card title="Appearance"><Tabs label="Theme" value={theme} onChange={(t) => setPrefs({ theme: t })} options={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }]} /></Card>
      <Suspense><AccountCard /></Suspense>
      <Card title="Backup and restore" sub={s.lastBackupAt ? `Last exported ${fmtStamp(s.lastBackupAt)}` : 'No backup exported yet'}>
        {isCloud ? <Notice tone="warn"><strong className="text-text">Your account has no automatic backups.</strong> Export a backup every week and keep it somewhere private: the file is readable by anyone who has it.</Notice> : <Notice tone="warn"><strong className="text-text">These records exist only in this browser, on this device.</strong> Clearing site data, removing the app, or losing the device deletes them, and they do not sync to your other devices. Export a backup every week and keep it somewhere private: the file is readable by anyone who has it.</Notice>}
        <div className="mt-4 flex flex-wrap gap-2"><Button variant="primary" icon={Download} onClick={() => act(exportBackup, 'Backup downloaded')}>Export backup</Button><Button icon={FileUp} onClick={async () => { const f = await pickFile('.json,application/json'); if (f) review(await f.text(), f.name); }}>Restore from file</Button></div>
        {snaps.length > 0 && <div className="mt-6"><h3>Safety copies</h3><p className="text-[13px] text-mute">Made automatically before a restore, reset or upgrade. The last five are kept in this browser.</p><ul className="mt-2 divide-y border-y">{snaps.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-2 py-2"><span className="flex-1">{x.reason}<span className="block text-[13px] text-mute">{fmtStamp(x.at)}</span></span><Button size="sm" icon={RotateCcw} onClick={() => review(x.payload, x.reason)}>Restore</Button></li>)}</ul></div>}
      </Card>
      <Card title="Privacy and storage"><Dl items={[['Where records live', isCloud ? 'Your private account, with a copy in this browser' : 'This browser (IndexedDB)'], ['Space used', store.used], ['Protected from automatic cleanup', store.safe == null ? 'Unknown' : store.safe ? 'Yes' : 'Not granted by this browser'], ['Data version', String(SCHEMA_VERSION)]]} />
        {store.safe === false && <Button size="sm" icon={HardDrive} className="mt-3" onClick={async () => { const ok = await navigator.storage.persist(); setStore({ ...store, safe: ok }); (ok ? toast.success : toast.info)(ok ? 'Storage is protected' : 'The browser declined. Installing the app often helps.'); }}>Ask for protected storage</Button>}
        <p className="mt-3 text-[13px] text-mute">{isCloud ? 'The copy in this browser lets you read your records offline. Anyone who can unlock this device can open the app, so use a device passcode.' : 'There is no sign-in. Anyone who can open this browser profile can read these records, so rely on your device passcode, and restrict access to wherever you host the app.'}</p></Card>
      <Card title="Erase everything"><p className="mb-3 text-mute">{isCloud ? 'Deletes every record from your account, on all your devices. A safety copy is kept in this browser first.' : 'Deletes every record in this browser and returns to the first screen. A safety copy is kept here first.'}</p><Button variant="danger" icon={Trash2} onClick={() => askConfirm({ title: 'Erase all records?', body: 'Every client, project, payment, goal and savings entry will be removed. Export a backup first if you have not.', action: 'Erase everything', danger: true, typeToConfirm: 'ERASE', run: () => act(resetWorkspace) })}>Erase all records</Button></Card>
      <Modal open={!!pending} onClose={() => setPending(null)} title={pending?.p.ok ? 'Restore this backup?' : 'This file cannot be restored'} sub={pending?.name} footer={<><Button onClick={() => setPending(null)}>{pending?.p.ok ? 'Cancel' : 'Close'}</Button>{pending?.p.ok && <Button variant="danger" onClick={async () => { const t = pending.text; setPending(null); await act(() => restoreBackup(t), 'Backup restored'); }}>Replace my records</Button>}</>}>
        {pending && (pending.p.ok ? <><p>Everything currently in the app{isCloud && ', on all your devices,'} is replaced by the file. A safety copy is made first.</p><Dl items={[['Exported', fmtStamp(pending.p.exportedAt)], ...Object.entries(LIST).map(([k, l]): [string, string] => [l, String(pending.p.counts[k] ?? 0)])]} />{pending.p.warnings.map((w) => <p key={w} className="mt-2 text-[13px] text-warn">{w}</p>)}</> : <><p>Nothing was changed.</p><ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-bad">{pending.p.errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}</ul></>)}
      </Modal>
    </div>
  );
}
