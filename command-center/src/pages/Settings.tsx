import { lazy, Suspense, useEffect, useState } from 'react';
import { isCloud } from '@/cloud/config';
import { Download, FileUp, HardDrive, RotateCcw, Share, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { commit, getData, getRepository, resetWorkspace, restoreBackup, useData, useSettings } from '@/data/store';
import { patch, save } from '@/data/actions';
import { newerThan, parseBackup, serialize, serializeBusiness, type Parsed } from '@/data/backup';
import type { Snapshot } from '@/data/repository';
import { SCHEMA_VERSION } from '@/domain/schema';
import { diffDays, fmtStamp, today } from '@/domain/dates';
import { FORMS } from '@/entities/fields';
import { FieldForm } from '@/entities/FieldForm';
import { spaceTitle } from '@/domain/personal';
import { device } from '@/lib/device';
import { act, download, pickFile } from '@/lib/files';
import { askConfirm, setPrefs, useUi } from '@/ui/state';
import { Button, Card, Dl, LinkButton, Modal, Notice, Switch, Tabs } from '@/ui/kit';

const AccountCard = isCloud ? lazy(() => import('@/cloud/AccountCard')) : () => null;
const LIST = { clients: 'Clients', deals: 'Deals', projects: 'Projects', tasks: 'Tasks', transactions: 'Transactions', invoices: 'Invoices', documents: 'Documents', upworkJobs: 'Upwork jobs', portfolio: 'Portfolio items', goals: 'Goals', savings: 'Savings entries' } as const;
export async function exportBackup() {
  const s = getData().settings[0];
  await commit({ put: { settings: [{ ...s, lastBackupAt: new Date().toISOString() }] } });
  download(`aurex-backup-${today()}.json`, serialize(getData()));
}
/** A copy without personal sections, for an accountant or partner. */
export const exportBusiness = async () => download(`aurex-business-${today()}.json`, serializeBusiness(getData()));
export default function Settings() {
  const d = useData();
  const s = useSettings();
  const { theme, masked, density } = useUi();
  const me = s.personal, setMe = (v: Partial<typeof me>, msg: string) => act(() => patch('settings', s, { personal: { ...me, ...v } }), msg);
  const age = s.lastBackupAt ? diffDays(today(), s.lastBackupAt.slice(0, 10)) : null;
  const [typed, setTyped] = useState('');
  const [pending, setPending] = useState<{ text: string; p: Parsed; name: string } | null>(null);
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [store, setStore] = useState<{ used: string; safe: boolean | null }>({ used: '', safe: null });
  useEffect(() => {
    void getRepository().listSnapshots().then(setSnaps);
    void navigator.storage?.estimate?.().then(async (e) => setStore({ used: `${((e.usage ?? 0) / 1e6).toFixed(1)} MB`, safe: (await navigator.storage.persisted?.()) ?? null })).catch(() => {});
  }, [d]);
  const review = (text: string, name: string) => { setTyped(''); setPending({ text, name, p: parseBackup(text) }); };
  const lost = pending?.p.ok ? newerThan(pending.p.exportedAt, d) : 0;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Card title="Company"><FieldForm key={s.updatedAt} id="company" fields={FORMS.settings!.fields} initial={s} onSubmit={async (v) => { await save('settings', v); toast.success('Settings saved'); }} /><Button className="mt-4" variant="primary" type="submit" form="company">Save settings</Button></Card>
      <Card title="Appearance" sub="For this device">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"><span>Theme</span><Tabs label="Theme" value={theme} onChange={(t) => setPrefs({ theme: t })} options={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }]} /></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><span>Pipeline cards</span><Tabs label="Pipeline cards" value={density} onChange={(x) => setPrefs({ density: x })} options={[{ id: 'detailed', label: 'Detailed' }, { id: 'compact', label: 'Compact' }]} /></div>
        <Switch label="Hide amounts on screen" hint="Shows dots in place of money, for when others can see the phone. Invoices and exports still show real figures." on={masked} onChange={(x) => setPrefs({ masked: x })} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><span>Overview sections</span><LinkButton size="sm" to="/?customize=1">Customize</LinkButton></div>
      </Card>
      <Card title="Personal space" sub="Kept apart from the business">
        <Switch label="Show my personal space" hint="Turning it off hides it. Nothing you wrote is deleted." on={me.enabled} onChange={(enabled) => setMe({ enabled }, enabled ? 'Personal space is on' : 'Personal space is hidden')} />
        {me.enabled && <><Switch label="Deen" on={me.deen} onChange={(deen) => setMe({ deen }, 'Saved')} /><Switch label="Education" on={me.education} onChange={(education) => setMe({ education }, 'Saved')} /><Switch label="Physique" on={me.physique} onChange={(physique) => setMe({ physique }, 'Saved')} />
          <form key={me.title} className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const title = String(new FormData(e.currentTarget).get('title')).trim(); if (title !== spaceTitle(s)) void setMe({ title: title.slice(0, 80) }, 'Name saved'); }}><label className="min-w-48 flex-1 text-[13px] font-medium">Name of the space<input dir="auto" name="title" maxLength={80} className="input mt-1 font-normal" defaultValue={spaceTitle(s)} /></label><Button type="submit">Save</Button></form></>}
      </Card>
      <Suspense><AccountCard /></Suspense>
      <Card title="Backup and restore" sub={s.lastBackupAt ? `Last exported ${fmtStamp(s.lastBackupAt)}` : 'No backup exported yet'}>
        {isCloud ? <Notice tone="warn"><strong className="text-text">Your account has no automatic backups.</strong> Export a backup every week and keep it somewhere private: the file is readable by anyone who has it.</Notice> : <Notice tone="warn"><strong className="text-text">These records exist only in this browser, on this device.</strong> Clearing site data, removing the app, or losing the device deletes them, and they do not sync to your other devices. Export a backup every week and keep it somewhere private: the file is readable by anyone who has it.</Notice>}
        <div className="mt-4 flex flex-wrap gap-2"><Button variant="primary" icon={Download} onClick={() => act(exportBackup, 'Backup downloaded')}>Export backup</Button><Button icon={Share} onClick={() => act(exportBusiness, 'Business copy downloaded')}>Export business only</Button><Button icon={FileUp} onClick={async () => { const f = await pickFile('.json,application/json'); if (f) review(await f.text(), f.name); }}>Restore from file</Button></div>
        <p className="mt-3 text-[13px] text-mute">The business copy leaves out the personal space, reviews, plans, personal tasks and goals, and savings. It is for sharing and cannot be restored.</p>
        {age != null && age > 7 && <p className="mt-2 text-[14px] text-warn">Your last backup is {age} days old.</p>}
        {snaps.length > 0 && <div className="mt-6"><h3>Safety copies</h3><p className="text-[13px] text-mute">Made automatically before a restore, reset or upgrade. The last five are kept in this browser.</p><ul className="mt-2 divide-y border-y">{snaps.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-2 py-2"><span className="flex-1">{x.reason}<span className="block text-[13px] text-mute">{fmtStamp(x.at)}</span></span><Button size="sm" icon={RotateCcw} onClick={() => review(x.payload, x.reason)}>Restore</Button></li>)}</ul></div>}
      </Card>
      <Card title="Privacy and storage"><Dl items={[['Where records live', isCloud ? `Your private account${device().keepCopy ? ', with a copy in this browser' : ' only'}` : 'This browser (IndexedDB)'], ['Space used', store.used], ['Protected from automatic cleanup', store.safe == null ? 'Unknown' : store.safe ? 'Yes' : 'Not granted by this browser'], ['Data version', String(SCHEMA_VERSION)]]} />
        {store.safe === false && <Button size="sm" icon={HardDrive} className="mt-3" onClick={async () => { const ok = await navigator.storage.persist(); setStore({ ...store, safe: ok }); (ok ? toast.success : toast.info)(ok ? 'Storage is protected' : 'The browser declined. Installing the app often helps.'); }}>Ask for protected storage</Button>}
        <p className="mt-3 text-[13px] text-mute">{isCloud ? 'If a copy is kept in this browser it is not encrypted by the app. It relies on your device passcode and the phone’s own storage protection.' : 'There is no sign-in. Anyone who can open this browser profile can read these records, so rely on your device passcode, and restrict access to wherever you host the app.'}</p></Card>
      <Card title="Erase everything"><p className="mb-3 text-mute">{isCloud ? 'Deletes every record from your account, on all your devices. A safety copy is kept in this browser first.' : 'Deletes every record in this browser and returns to the first screen. A safety copy is kept here first.'}</p><Button variant="danger" icon={Trash2} onClick={() => askConfirm({ title: 'Erase all records?', body: 'Every client, project, payment, goal and savings entry will be removed. Export a backup first if you have not.', action: 'Erase everything', danger: true, typeToConfirm: 'ERASE', run: () => act(resetWorkspace) })}>Erase all records</Button></Card>
      <Modal open={!!pending} onClose={() => setPending(null)} title={pending?.p.ok ? 'Restore this backup?' : 'This file cannot be restored'} sub={pending?.name} footer={<><Button onClick={() => setPending(null)}>{pending?.p.ok ? 'Cancel' : 'Close'}</Button>{pending?.p.ok && <Button variant="danger" disabled={lost > 0 && typed.trim().toUpperCase() !== 'REPLACE'} onClick={async () => { const t = pending.text; setPending(null); await act(() => restoreBackup(t), 'Backup restored'); }}>Replace my records</Button>}</>}>
        {pending && (pending.p.ok ? <><p>Everything currently in the app{isCloud && ', on all your devices,'} is replaced by the file. A safety copy is made first.</p><Dl items={[['Exported', fmtStamp(pending.p.exportedAt)], ...Object.entries(LIST).map(([k, l]): [string, string] => [l, String(pending.p.counts[k] ?? 0)])]} />{lost > 0 && <div className="mt-4 space-y-3"><Notice tone="warn"><strong className="text-text">This file is older than your records.</strong> {lost} {lost === 1 ? 'record was' : 'records were'} added or changed after it was made, and would be lost.</Notice><label className="block text-[13px] font-medium">Type REPLACE to go ahead<input className="input mt-1 font-normal" autoComplete="off" autoCapitalize="characters" value={typed} onChange={(e) => setTyped(e.target.value)} /></label></div>}{pending.p.warnings.map((w) => <p key={w} className="mt-2 text-[13px] text-warn">{w}</p>)}</> : <><p>Nothing was changed.</p><ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-bad">{pending.p.errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}</ul></>)}
      </Modal>
    </div>
  );
}
