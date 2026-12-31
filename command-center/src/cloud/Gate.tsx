import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Mark, Modal, Notice, Wordmark } from '@/ui/kit';
import { LABELS } from '@/data/actions';
import { enterCode, explain, finishEnrolment, forgetDevice, route, signIn, start, startEnrolment, type Enrolment } from './session';
import { useCloud } from './state';

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return <main className="grid min-h-dvh place-items-center px-5 py-10"><div className="w-full max-w-sm animate-page"><div className="flex items-center gap-4"><Mark className="h-9 text-gold" /><Wordmark className="h-4" /></div><h1 className="mt-10 text-2xl tracking-tight">{title}</h1>{children}</div></main>;
}
function useTry() {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setError(''); try { await f(); return true; } catch (e) { setError(explain(e)); return false; } finally { setBusy(false); } };
  return { error, busy, run };
}
const Problem = ({ children }: { children: string }) => (children ? <p role="alert" className="text-bad">{children}.</p> : null);
const CodeInput = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <label className="block"><span className="mb-1 block text-[13px] text-mute">6-digit code</span><input className="input num" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))} /></label>
);

function Password() {
  const { error, busy, run } = useTry();
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(() => signIn(String(f.get('email')).trim(), String(f.get('password')))); };
  return <Frame title="Sign in"><form onSubmit={submit} className="mt-6 space-y-4">
    <label className="block"><span className="mb-1 block text-[13px] text-mute">Email</span><input className="input" type="email" name="email" autoComplete="username" required /></label>
    <label className="block"><span className="mb-1 block text-[13px] text-mute">Password</span><input className="input" type="password" name="password" autoComplete="current-password" required /></label>
    <Problem>{error}</Problem><Button variant="primary" type="submit" disabled={busy} className="w-full">{busy ? 'Signing in' : 'Sign in'}</Button>
  </form></Frame>;
}
function Code() {
  const { error, busy, run } = useTry();
  const [code, setCode] = useState('');
  return <Frame title="Enter your code"><p className="mt-2 text-mute">Open your authenticator app and enter the code for AUREX Command Center.</p><form className="mt-6 space-y-4" onSubmit={async (e) => { e.preventDefault(); if (!(await run(() => enterCode(code)))) setCode(''); }}><CodeInput value={code} onChange={setCode} /><Problem>{error}</Problem><Button variant="primary" type="submit" disabled={busy || code.length < 6} className="w-full">Continue</Button><Button className="w-full" onClick={() => void forgetDevice()}>Use another account</Button></form></Frame>;
}
/** Shows the QR code and confirms the first code. Shared by first sign-in and Settings. */
export function Enrol({ name, onDone }: { name: string; onDone: () => Promise<unknown> | void }) {
  const { error, busy, run } = useTry();
  const [e, setE] = useState<Enrolment | null>(null), [code, setCode] = useState('');
  const began = useRef(false);
  const begin = () => run(async () => setE(await startEnrolment(name)));
  useEffect(() => { if (!began.current) { began.current = true; void begin(); } });
  if (!e) return <div className="mt-6 space-y-4"><Problem>{error}</Problem>{error && <Button onClick={begin}>Try again</Button>}</div>;
  return <form className="mt-5 space-y-4" onSubmit={async (x) => { x.preventDefault(); if (!(await run(async () => { await finishEnrolment(e.id, code); await onDone(); }))) setCode(''); }}>
    <p className="text-mute">Scan this with an authenticator app. If the app is on this phone, copy the setup key into it instead.</p>
    <img src={e.qr} alt="QR code for your authenticator app" className="mx-auto size-48 rounded-md bg-white p-2" />
    <div><span className="text-[13px] text-mute">Setup key</span><code className="mt-1 block select-all break-all rounded-md border bg-card p-2.5 text-[13px]">{e.secret}</code></div>
    <CodeInput value={code} onChange={setCode} /><Problem>{error}</Problem>
    <Button variant="primary" type="submit" disabled={busy || code.length < 6} className="w-full">Confirm</Button>
  </form>;
}

function ClashHost() {
  const c = useCloud((s) => s.clash);
  return <Modal open={!!c} onClose={() => c?.answer(false)} title={c?.deleted ? 'This was deleted on another device' : 'This was changed on another device'} sub={c ? `${LABELS[c.table]}${c.name ? `: ${c.name}` : ''}` : ''} footer={<><Button onClick={() => c?.answer(false)}>{c?.deleted ? 'Leave it deleted' : 'Keep the other version'}</Button><Button variant="primary" onClick={() => c?.answer(true)}>Save my version</Button></>}><p>{c?.deleted ? 'Saving your version brings it back.' : 'Saving your version replaces the newer one. Keeping the other version discards the change you just made.'}</p></Modal>;
}

export function Gate({ children }: { children: ReactNode }) {
  const stage = useCloud((s) => s.stage);
  useEffect(start, []);
  if (stage === 'open') return <>{children}<ClashHost /></>;
  if (stage === 'password') return <Password />;
  if (stage === 'code') return <Code />;
  if (stage === 'enroll') return <Frame title="Protect your account"><Enrol name="Main" onDone={route} /><div className="mt-5"><Notice>This is needed once. Without a code from this app, your records stay locked, even to someone who has your password.</Notice></div></Frame>;
  if (stage === 'unreachable') return <Frame title="No connection"><p className="mb-5 mt-2 text-mute">The sign-in service did not answer. Check the internet, then try again.</p><Button variant="primary" onClick={() => void route().catch(() => {})}>Try again</Button></Frame>;
  return <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading"><Mark className="h-8 animate-pulse-soft text-gold" /></div>;
}
