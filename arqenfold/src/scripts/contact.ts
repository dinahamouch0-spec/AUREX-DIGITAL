const form = document.querySelector<HTMLFormElement>('#brief')!;
const status = document.querySelector<HTMLElement>('#form-status')!;
const button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
const fields = ['name', 'email', 'project'].map((id) => document.getElementById(id) as HTMLInputElement);
const messages: Record<string, string> = {
  name: 'Please add your name.',
  email: 'Please add an email address we can reply to, like name@example.com.',
  project: 'Please tell us a little about the project.',
};

// The browser's own bubbles are the fallback when this script does not run.
form.noValidate = true;

function check(f: HTMLInputElement) {
  const bad = !f.value.trim() || !f.validity.valid;
  document.getElementById(`${f.id}-e`)!.textContent = bad ? messages[f.id] : '';
  f.setAttribute('aria-invalid', String(bad));
  return !bad;
}
fields.forEach((f) => f.addEventListener('input', () => f.getAttribute('aria-invalid') === 'true' && check(f)));

document.querySelectorAll<HTMLAnchorElement>('[data-need]').forEach((a) => a.addEventListener('click', () => {
  (document.getElementById(`need-${a.dataset.need}`) as HTMLInputElement).checked = true;
}));

const asText = (d: FormData) => ['need', 'name', 'email', 'project', 'budget']
  .filter((k) => d.get(k)).map((k) => `${k[0].toUpperCase()}${k.slice(1)}: ${d.get(k)}`).join('\n');

function failed(data: FormData) {
  const p = document.createElement('p');
  p.textContent = 'Your brief did not send. Everything you wrote is still here. Try again, or copy it to keep it safe.';
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'copy';
  copy.textContent = 'Copy my brief';
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(asText(data)); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Copying is blocked here. Please select the text instead.'; }
  };
  status.replaceChildren(p, copy);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.replaceChildren();
  const bad = fields.filter((f) => !check(f));
  if (bad.length) return bad[0].focus();
  const data = new FormData(form);
  button.disabled = true;
  button.textContent = 'Sending';
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(data as unknown as Record<string, string>),
    });
    if (!res.ok) throw new Error(String(res.status));
    form.reset();
    form.hidden = true;
    const sent = document.querySelector<HTMLElement>('#sent')!;
    sent.hidden = false;
    sent.focus();
  } catch {
    failed(data);
  } finally {
    button.disabled = false;
    button.textContent = 'Send the brief';
  }
});

export {};
