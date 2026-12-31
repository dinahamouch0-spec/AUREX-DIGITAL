/** Sign-in and the life of a session. All checks that matter are made by the server; this only decides what to show. */
import { createClient, type AuthError } from '@supabase/supabase-js';
import { onClash, refresh, setRepository, useApp } from '@/data/store';
import { emptyData } from '@/domain/schema';
import { CLOUD_KEY, CLOUD_URL } from './config';
import { CloudRepository } from './repository';
import { useCloud } from './state';

export const api = createClient(CLOUD_URL, CLOUD_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'aurex.session' } });
/** Who last opened the app here, so their copy can be read when there is no connection. An ID, not a credential. */
const LAST = 'aurex.user';
let repo: CloudRepository | null = null, openFor = '';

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
  if (openFor !== user) {
    openFor = user;
    repo = new CloudRepository(api, user, {
      online: (online) => { if (useCloud.getState().online !== online) useCloud.setState({ online }); },
      signedOut: () => { void close(); },
    });
    setRepository(repo);
    localStorage.setItem(LAST, user);
  }
  useCloud.setState({ stage: 'open' });
  await refresh();
}
async function close() {
  openFor = ''; repo = null;
  useApp.setState({ status: 'loading', data: emptyData(), saveError: '' });
  useCloud.setState({ stage: 'password', email: '' });
}

/** Look at the session and show the right screen: password, first-time setup, code, or the app. */
export async function route() {
  const { data: { session }, error } = await api.auth.getSession();
  if (!session) {
    // No answer from the server is not a sign-out. Keep the local copy readable.
    const last = localStorage.getItem(LAST);
    if (last && localStorage.getItem('aurex.session') && (error || !navigator.onLine)) { useCloud.setState({ online: false }); return openRecords(last); }
    return forgetDevice();
  }
  useCloud.setState({ email: session.user.email ?? '' });
  const level = must(await api.auth.mfa.getAuthenticatorAssuranceLevel());
  if (level.currentLevel === 'aal2') return openRecords(session.user.id);
  const factors = await api.auth.mfa.listFactors();
  if (factors.error) { useCloud.setState({ stage: 'unreachable' }); return; }
  useCloud.setState({ stage: factors.data.totp.length ? 'code' : 'enroll' });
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
  const { error } = await api.auth.signOut({ scope: everywhere ? 'global' : 'local' });
  if (error && everywhere) throw error;
  await forgetDevice();
}
export async function forgetDevice() {
  const user = localStorage.getItem(LAST), mine = repo ?? (user ? new CloudRepository(api, user, { online: () => {}, signedOut: () => {} }) : null);
  await close();
  localStorage.removeItem(LAST); localStorage.removeItem('aurex.session');
  await mine?.forget();
}

let started = false;
export function start() {
  if (started) return;
  started = true;
  onClash((c) => new Promise((resolve) => useCloud.setState({ clash: { ...c, answer: (keep) => { useCloud.setState({ clash: null }); resolve(keep); } } })));
  api.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') void forgetDevice(); });
  const look = () => { if (document.visibilityState === 'visible' && useCloud.getState().stage === 'open') void refresh(); };
  for (const e of ['focus', 'online']) window.addEventListener(e, look);
  window.addEventListener('offline', () => useCloud.setState({ online: false }));
  document.addEventListener('visibilitychange', look);
  setInterval(look, 45_000);
  void route().catch(() => useCloud.setState({ stage: 'unreachable' }));
}
