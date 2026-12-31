/** The one add/edit dialog and the one confirmation dialog, mounted once for the whole app. */
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button, Modal, Notice } from '@/ui/kit';
import { askConfirm, closeForm, useUi, type FormRequest } from '@/ui/state';
import { FORMS } from './fields';
import { FieldForm } from './FieldForm';
import { getData, useData } from '@/data/store';
import { deletionImpact, LABELS, remove, save, titleOf } from '@/data/actions';
import { findDuplicate } from '@/data/csv';
import { SCHEMAS, type Client, type TableName } from '@/domain/schema';
import { act } from '@/lib/files';

/** Schema defaults for a blank record, so forms open with real starting values. */
function blank(table: TableName) {
  const shape = (SCHEMAS[table] as unknown as { shape: Record<string, { safeParse: (x: unknown) => { success: boolean; data?: unknown } }> }).shape;
  return Object.fromEntries(Object.entries(shape).flatMap(([k, s]) => { const r = s.safeParse(undefined); return r.success ? [[k, r.data]] : []; }));
}

export function FormHost() {
  const forms = useUi((s) => s.forms);
  return <>{forms.map((f) => <RecordDialog key={f.key} req={f} />)}</>;
}
function RecordDialog({ req }: { req: FormRequest }) {
  const def = FORMS[req.table]!;
  const d = useData();
  const dirty = useRef(false);
  const [busy, setBusy] = useState(false);
  const [dup, setDup] = useState<{ v: Record<string, unknown>; name: string } | null>(null);
  const existing = useMemo(() => (req.id ? (getData()[req.table] as { id: string }[]).find((r) => r.id === req.id) : undefined), [req]);
  const initial = useMemo(() => ({ ...blank(req.table), ...def.defaults?.(getData()), ...existing, ...req.defaults }), [req, def, existing]);
  const close = () => closeForm(req.key);
  const formId = `form-${req.key}`;

  async function store(v: Record<string, unknown>) {
    setBusy(true);
    try {
      const { record, undo, isNew } = await save(req.table, v as never);
      const text = `${LABELS[req.table]} ${isNew ? 'added' : 'saved'}`;
      toast.success(text, { action: { label: 'Undo', onClick: () => { void act(undo, 'Undone'); } } });
      req.onSaved?.((record as { id: string }).id);
      close();
    } finally { setBusy(false); }
  }
  async function submit(v: Record<string, unknown>) {
    if (req.table === 'clients') {
      const m = findDuplicate(v as unknown as Client, d.clients);
      if (m && dup?.name !== m.name) { setDup({ v, name: m.name }); return; }
    }
    await store(v);
  }
  return (
    <Modal open onClose={close} title={`${existing ? 'Edit' : 'Add'} ${def.title}`} wide={def.fields.length > 9}
      onAttemptClose={() => { if (!dirty.current) return true; askConfirm({ title: 'Discard changes?', body: 'What you typed in this form has not been saved.', action: 'Discard', danger: true, run: close }); return false; }}
      footer={<>
        {existing && req.table !== 'settings' && <><Button variant="ghost" className="!text-bad" onClick={() => confirmDelete(req.table, existing.id, close)}>Delete</Button><span className="flex-1" /></>}
        <Button onClick={() => { if (dirty.current) askConfirm({ title: 'Discard changes?', body: 'What you typed in this form has not been saved.', action: 'Discard', danger: true, run: close }); else close(); }}>Cancel</Button>
        <Button variant="primary" type="submit" form={formId} disabled={busy}>{dup ? 'Save anyway' : existing ? 'Save' : `Add ${def.title}`}</Button>
      </>}>
      {dup && <div className="mb-4"><Notice tone="warn">This looks like <strong className="text-text">{dup.name}</strong>, who is already in your clients. Save anyway if they are different.</Notice></div>}
      <FieldForm id={formId} fields={def.fields} initial={initial} onSubmit={submit} onChange={def.onChange} onDirty={() => { dirty.current = true; }} />
    </Modal>
  );
}

export function confirmDelete(table: TableName, id: string, after?: () => void) {
  const rec = (getData()[table] as { id: string }[]).find((r) => r.id === id);
  if (!rec) return;
  const i = deletionImpact(table, id);
  const label = LABELS[table].toLowerCase();
  const name = titleOf(rec as never);
  askConfirm(i.blocked
    ? { title: `This ${label} cannot be deleted`, body: i.blocked, action: 'Close', blocked: true, run: () => {} }
    : { title: `Delete this ${label}?`, body: name ? `“${name}” will be removed.` : 'It will be removed.', effects: i.effects, action: `Delete ${label}`, danger: true, run: async () => { if (await act(() => remove(table, id), `${LABELS[table]} deleted`)) after?.(); } });
}

export function ConfirmHost() {
  const c = useUi((s) => s.confirm);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => { useUi.setState({ confirm: null }); setTyped(''); };
  if (!c) return null;
  return (
    <Modal open onClose={close} title={c.title} footer={<>
      {!c.blocked && <Button onClick={close}>Cancel</Button>}
      <Button variant={c.danger ? 'danger' : 'primary'} disabled={busy || (!!c.typeToConfirm && typed !== c.typeToConfirm)} onClick={async () => { setBusy(true); try { close(); await c.run(); } finally { setBusy(false); } }}>{c.action}</Button>
    </>}>
      <p className="break-words">{c.body}</p>
      {!!c.effects?.length && <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-mute">{c.effects.map((e) => <li key={e}>{e}</li>)}</ul>}
      {c.typeToConfirm && <label className="mt-4 block text-[13px]">Type <strong>{c.typeToConfirm}</strong> to continue<input className="input mt-1" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></label>}
    </Modal>
  );
}
