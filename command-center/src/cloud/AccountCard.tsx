import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Lock, LogOut, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { act } from '@/lib/files';
import { fmtStamp } from '@/domain/dates';
import { device, setDevice, LOCK_CHOICES } from '@/lib/device';
import { askConfirm } from '@/ui/state';
import { Badge, Button, Card, IconButton, Modal, Switch } from '@/ui/kit';
import { Enrol } from './Gate';
import { changePassword, explain, keepCopyHere, listAuthenticators, lockNow, removeAuthenticator, signOut } from './session';
import { useCloud } from './state';

export default function AccountCard() {
  const { email, online, syncedAt, signedInAt } = useCloud();
  const [dev, setDev] = useState(device()), [busy, setBusy] = useState(false);
  const [list, setList] = useState<{ id: string; created_at: string }[]>([]), [open, setOpen] = useState<'' | 'factor' | 'password'>(''), [error, setError] = useState('');
  const load = () => listAuthenticators().then(setList).catch(() => {});
  useEffect(() => { void load(); }, []);
  const password = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), a = String(f.get('new')), b = String(f.get('again'));
    if (a.length < 14) return setError('Use at least 14 characters');
    if (a !== b) return setError('The two passwords do not match');
    try { await changePassword(a); setOpen(''); toast.success('Password changed'); } catch (x) { setError(explain(x)); }
  };
  return <Card title="Account and security" sub={email}>
    <dl className="mb-5 divide-y border-y">{([['Two-step sign-in', <Badge tone={list.length ? 'ok' : 'neutral'}>{list.length ? 'On' : 'Checking'}</Badge>], ['Signed in', signedInAt ? fmtStamp(signedInAt) : 'Unknown'], ['Last synced', syncedAt ? fmtStamp(syncedAt) : 'Not yet'], ['Connection', online ? 'Online' : 'Offline']] as const).map(([k, v]) => <div key={k} className="flex min-h-11 items-center justify-between gap-3"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>)}</dl>
    <h3>This device</h3>
    <div className="mb-5 mt-1 divide-y border-y">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-2"><label htmlFor="auto-lock">Lock after no activity<span className="block text-[13px] text-mute">Opens again with your password</span></label><select id="auto-lock" className="input !w-auto" value={dev.lockAfter} onChange={(e) => { setDevice({ lockAfter: +e.target.value }); setDev(device()); toast.success('Saved'); }}>{LOCK_CHOICES.map((n) => <option key={n} value={n}>{n ? `${n} ${n === 1 ? 'minute' : 'minutes'}` : 'Never'}</option>)}</select></div>
      <Switch label="Keep a copy for offline use" hint="Off is more private: records are held only while the app is open, and it needs a connection." on={dev.keepCopy} disabled={busy || !online} onChange={async (on) => { setBusy(true); await act(() => keepCopyHere(on), on ? 'A copy is kept on this device' : 'The copy was removed from this device'); setDev(device()); setBusy(false); }} />
    </div>
    <h3>Authenticators</h3>
    <ul className="mt-1 divide-y border-y">{list.map((f, i) => <li key={f.id} className="flex items-center justify-between py-1.5"><span>Authenticator {i + 1}<span className="ml-2 text-[13px] text-mute">Added {f.created_at.slice(0, 10)}</span></span>{list.length > 1 && <IconButton label={`Remove authenticator ${i + 1}`} icon={Trash2} onClick={() => askConfirm({ title: 'Remove this authenticator?', body: 'Its codes stop working. Keep the one you still have.', action: 'Remove', danger: true, run: () => act(async () => { await removeAuthenticator(f.id); await load(); }, 'Authenticator removed') })} />}</li>)}</ul>
    {list.length === 1 && <p className="mt-2 text-[13px] text-mute">Add a second one on another device, so losing your phone does not lock you out. If you ever lose every authenticator, the owner of the Supabase project has to remove it in the Supabase dashboard before you can sign in.</p>}
    <div className="mt-4 flex flex-wrap gap-2"><Button icon={Plus} disabled={!online} onClick={() => setOpen('factor')}>Add authenticator</Button><Button icon={KeyRound} disabled={!online} onClick={() => { setError(''); setOpen('password'); }}>Change password</Button><Button icon={Lock} onClick={() => lockNow()}>Lock now</Button><Button icon={LogOut} onClick={() => act(() => signOut())}>Sign out</Button><Button variant="danger" disabled={!online} onClick={() => askConfirm({ title: 'Sign out everywhere?', body: 'Every phone and computer has to sign in again. Use this if a device is lost.', action: 'Sign out everywhere', danger: true, run: () => act(() => signOut(true)) })}>Sign out everywhere</Button></div>
    <p className="mt-3 text-[13px] text-mute">Signing out removes your records and safety copies from this browser. They stay in your account.</p>
    <Modal open={open === 'factor'} onClose={() => setOpen('')} title="Add an authenticator">{open === 'factor' && <Enrol name="Extra" onDone={async () => { setOpen(''); await load(); toast.success('Authenticator added'); }} />}</Modal>
    <Modal open={open === 'password'} onClose={() => setOpen('')} title="Change password" footer={<Button variant="primary" type="submit" form="new-password">Change password</Button>}><form id="new-password" onSubmit={password} className="space-y-4">{[['new', 'New password'], ['again', 'Repeat new password']].map(([k, l]) => <label key={k} className="block"><span className="mb-1 block text-[13px] text-mute">{l}</span><input className="input" type="password" name={k} autoComplete="new-password" required /></label>)}{error && <p role="alert" className="text-bad">{error}.</p>}</form></Modal>
  </Card>;
}
