import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Mark, Notice, Wordmark } from '@/ui/kit';
import { device, setDevice } from '@/lib/device';
import { enterCode, explain, finishEnrolment, forgetDevice, route, signIn, signOut, start, startEnrolment, unlock, type Enrolment } from './session';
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
  const notice = useCloud((s) => s.notice);
  const [keep, setKeep] = useState(device().keepCopy);
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(() => signIn(String(f.get('email')).trim(), String(f.get('password')))); };
  return <Frame title="Sign in">{notice && <div className="mt-5" role="status"><Notice tone="warn">{notice}</Notice></div>}<form onSubmit={submit} className="mt-6 space-y-4">
    <label className="block"><span className="mb-1 block text-[13px] text-mute">Email</span><input className="input" type="email" name="email" autoComplete="username" required /></label>
    <label className="block"><span className="mb-1 block text-[13px] text-mute">Password</span><input className="input" type="password" name="password" autoComplete="current-password" required /></label>
    <label className="flex min-h-11 items-start gap-3 py-1 text-[14px]"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-(--gold)" checked={keep} onChange={(e) => { setKeep(e.target.checked); setDevice({ keepCopy: e.target.checked }); }} /><span>This is my own device<span className="block text-[13px] text-mute">Keeps a readable copy here for offline use. Turn this off on a shared computer.</span></span></label>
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

function Locked() {
  const { error, busy, run } = useTry();
  const email = useCloud((s) => s.email);
  return <Frame title="Locked"><p className="mt-2 text-mute">Your records are off the screen. Enter your password to continue{email && <> as <span className="break-all text-text">{email}</span></>}.</p><form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget, p = String(new FormData(f).get('password')); void run(() => unlock(p)).then((ok) => { if (!ok) f.reset(); }); }}>
    <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
    <label className="block"><span className="mb-1 block text-[13px] text-mute">Password</span><input className="input" type="password" name="password" autoComplete="current-password" required autoFocus /></label>
    <Problem>{error}</Problem><Button variant="primary" type="submit" disabled={busy} className="w-full">{busy ? 'Checking' : 'Unlock'}</Button><Button className="w-full" onClick={() => void signOut()}>Sign out instead</Button>
  </form></Frame>;
}

export function Gate({ children }: { children: ReactNode }) {
  const stage = useCloud((s) => s.stage);
  useEffect(start, []);
  if (stage === 'open') return <>{children}</>;
  if (stage === 'locked') return <Locked />;
  if (stage === 'password') return <Password />;
  if (stage === 'code') return <Code />;
  if (stage === 'enroll') return <Frame title="Protect your account"><Enrol name="Main" onDone={route} /><div className="mt-5"><Notice>This is needed once. Without a code from this app, your records stay locked, even to someone who has your password.</Notice></div></Frame>;
  if (stage === 'unreachable') return <Frame title="No connection"><p className="mb-5 mt-2 text-mute">The sign-in service did not answer. Check the internet, then try again.</p><Button variant="primary" onClick={() => void route().catch(() => {})}>Try again</Button></Frame>;
  return <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading"><Mark className="h-8 animate-pulse-soft text-gold" /></div>;
}
