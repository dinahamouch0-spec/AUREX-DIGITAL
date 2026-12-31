/** Sign-in and the life of a session. All checks that matter are made by the server; this only decides what to show. */
import { createClient, type AuthError } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { closeWorkspace, refresh, setRepository } from '@/data/store';
import { clearUi, setPrefs } from '@/ui/state';
import { device, setDevice } from '@/lib/device';
import { CLOUD_KEY, CLOUD_URL } from './config';
import { forgetLock, isIdle, isLocked, setLocked, watchActivity } from './lock';
import { CloudRepository, diskName } from './repository';
import { useCloud } from './state';

export const api = createClient(CLOUD_URL, CLOUD_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'aurex.session' } });
/** Who last opened the app here, so their copy can be read when there is no connection. An ID, not a credential. */
const LAST = 'aurex.user', SESSION = 'aurex.session';
let repo: CloudRepository | null = null, openFor = '';
/** Rises with every sign-out and lock. Anything slower than that finds it has changed, and stops. */
let turn = 0;

export const explain = (e: unknown) => {
  const x = e as Partial<AuthError>;
  if (x.code === 'invalid_credentials') return 'The email or password is not right';
  if (x.code === 'mfa_verification_failed' || x.code === 'mfa_challenge_expired') return 'That code is not right, or has expired. Use the newest one';
  if (x.code === 'mfa_ip_address_mismatch') return 'Your internet connection changed during the check. Try again, and turn off iCloud Private Relay or a VPN if it keeps happening';
  if (x.code === 'over_request_rate_limit' || x.status === 429) return 'Too many attempts. Wait a few minutes, then try again';
  if (x.code === 'same_password') return 'Choose a password you have not used here before';
  if (x.name === 'AuthRetryableFetchError' || /fetch/i.test(x.message ?? '')) return 'There is no connection. Check the internet, then try again';
  return x.message?.replace(/\.+$/, '') || 'Something went wrong';
};
function must<R extends { data: unknown; error: unknown }>(r: R) { if (r.error) throw r.error; return r.data as Extract<R, { error: null }>['data']; }

async function openRecords(user: string) {
  // Closed for too long: ask for the password before anything is read, even from this device.
  if (isLocked() || isIdle()) return lock(user);
  if (openFor !== user) {
    repo?.close();
    openFor = user;
    const mine: CloudRepository = new CloudRepository(api, user, {
      online: (online) => { if (repo === mine) useCloud.setState({ online, ...(online ? { syncedAt: new Date().toISOString() } : {}) }); },
      signedOut: () => { if (repo === mine) void forgetDevice('Your sign-in has expired. Sign in again to continue.'); },
    }, undefined, device().keepCopy);
    repo = mine;
    setRepository(repo);
    localStorage.setItem(LAST, user);
  }
  useCloud.setState({ stage: 'open', notice: '' });
  setLocked(false);
  await refresh();
}
/** The one way out of an open workspace: requests are stopped, and records leave memory and the screen. */
function shut() {
  turn++;
  repo?.close();
  openFor = ''; repo = null;
  closeWorkspace();
  clearUi();
  toast.dismiss();
}

/** Look at the session and show the right screen: password, first-time setup, code, or the app. */
export async function route() {
  const mine = turn, moved = () => mine !== turn;
  const { data: { session }, error } = await api.auth.getSession();
  if (moved()) return;
  if (!session) {
    // No answer from the server is not a sign-out. Keep the local copy readable.
    const last = localStorage.getItem(LAST);
    if (last && localStorage.getItem(SESSION) && (error || !navigator.onLine)) { useCloud.setState({ online: false }); return openRecords(last); }
    return forgetDevice();
  }
  useCloud.setState({ email: session.user.email ?? '', signedInAt: session.user.last_sign_in_at ?? '' });
  const level = must(await api.auth.mfa.getAuthenticatorAssuranceLevel());
  if (moved()) return;
  if (level.currentLevel === 'aal2') return openRecords(session.user.id);
  const factors = await api.auth.mfa.listFactors();
  if (moved()) return;
  if (factors.error) { useCloud.setState({ stage: 'unreachable' }); return; }
  useCloud.setState({ stage: factors.data.totp.length ? 'code' : 'enroll' });
}

function lock(user = openFor) {
  if (!user) return;
  shut();
  localStorage.setItem(LAST, user);
  setLocked(true);
  useCloud.setState({ stage: 'locked' });
}
export const lockNow = () => lock();
/** The password is checked by the server on a separate, throwaway sign-in, so the open session is left as it is. */
export async function unlock(password: string) {
  const { data: { session } } = await api.auth.getSession();
  if (!session) return forgetDevice('Your sign-in has expired. Sign in again to continue.');
  const probe = createClient(CLOUD_URL, CLOUD_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'aurex.check' } });
  must(await probe.auth.signInWithPassword({ email: session.user.email!, password }));
  void probe.auth.signOut({ scope: 'local' });
  setLocked(false);
  await route();
}
/** Turning the copy off removes it from this device straight away; turning it on writes a new one. */
export async function keepCopyHere(on: boolean) {
  const user = openFor, old = repo;
  setDevice({ keepCopy: on });
  if (!user || !old) return;
  openFor = '';
  old.close(); await old.forget();
  await openRecords(user);
}

/**
 * Check a code. Supabase wants the challenge and the answer from one internet address, and phones can switch
 * between the two. A refused address does not use up the code, so start a fresh challenge a few times.
 */
async function verifyCode(factorId: string, code: string) {
  for (let i = 0; ; i++) {
    const { error } = await api.auth.mfa.challengeAndVerify({ factorId, code });
    if (error?.code !== 'mfa_ip_address_mismatch' || i === 5) return error;
  }
}
export async function signIn(email: string, password: string) { must(await api.auth.signInWithPassword({ email, password })); await route(); }
export async function enterCode(code: string) {
  // The code does not say which authenticator it came from, so try each one.
  const { totp } = must(await api.auth.mfa.listFactors());
  let last: unknown = new Error('No authenticator is set up');
  for (const f of totp) { const error = await verifyCode(f.id, code); if (!error) return route(); last = error; }
  throw last;
}
export interface Enrolment { id: string; qr: string; secret: string }
export async function startEnrolment(name: string): Promise<Enrolment> {
  for (const f of must(await api.auth.mfa.listFactors()).all) if (f.status === 'unverified') await api.auth.mfa.unenroll({ factorId: f.id });
  const d = must(await api.auth.mfa.enroll({ factorType: 'totp', issuer: 'AUREX Command Center', friendlyName: `${name} ${new Date().toISOString().slice(0, 19)}` }));
  return { id: d.id, qr: d.totp.qr_code, secret: d.totp.secret };
}
export async function finishEnrolment(id: string, code: string) { const error = await verifyCode(id, code); if (error) throw error; }
export async function listAuthenticators() { return must(await api.auth.mfa.listFactors()).totp; }
export async function removeAuthenticator(id: string) { must(await api.auth.mfa.unenroll({ factorId: id })); }
export async function changePassword(password: string) { must(await api.auth.updateUser({ password })); }

/** Sign out and remove the records from this browser. Everywhere also ends the sessions on other devices. */
export async function signOut(everywhere = false) {
  if (!everywhere) {
    // The records go first. Telling the server gets a few seconds, then this device forgets the session regardless.
    shut(); useCloud.setState({ stage: 'password' });
    await Promise.race([api.auth.signOut({ scope: 'local' }).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
    return forgetDevice();
  }
  const { error } = await api.auth.signOut({ scope: 'global' });
  if (error) throw error;
  await forgetDevice();
}
/** Remove every trace of the workspace from this browser and return to the sign-in page. */
export async function forgetDevice(notice = '') {
  const user = localStorage.getItem(LAST), mine = repo;
  shut(); setPrefs({ dismissed: [], masked: false });
  localStorage.removeItem(LAST); localStorage.removeItem(SESSION); forgetLock();
  useCloud.setState({ stage: 'password', email: '', notice, syncedAt: '', signedInAt: '' });
  await mine?.forget();
  if (user) await new CloudRepository(api, user, { online: () => {}, signedOut: () => {} }).forget().catch(() => indexedDB.deleteDatabase(diskName(user)));
}

let started = false;
export function start() {
  if (started) return;
  started = true;
  api.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT' && useCloud.getState().stage !== 'password') void forgetDevice(); });
  const isOpen = () => useCloud.getState().stage === 'open';
  watchActivity(isOpen, () => lock());
  const look = () => { if (document.visibilityState === 'visible' && isOpen()) void refresh(); };
  for (const e of ['focus', 'online']) window.addEventListener(e, look);
  window.addEventListener('offline', () => useCloud.setState({ online: false }));
  document.addEventListener('visibilitychange', look);
  setInterval(look, 45_000);
  void route().catch(() => useCloud.setState({ stage: 'unreachable' }));
}
