import { useMemo, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import type { FieldDef, Kind } from './fields';
import { Button, Field, IconButton, cx } from '@/ui/kit';
import { currencySign, centsToInput, parseMoney } from '@/domain/money';
import { useData } from '@/data/store';
import { ValidationError } from '@/data/actions';
import { openForm } from '@/ui/state';
import { imageSrc, pickFile, readImage } from '@/lib/files';
import { toast } from 'sonner';
import type { Data } from '@/domain/schema';

type V = Record<string, any>;
const kindOf = (f: FieldDef, v: V): Kind => (typeof f.kind === 'function' ? f.kind(v) : f.kind ?? 'text');
const isNum = (k: Kind) => k === 'money' || k === 'int' || k === 'number';
const toText = (k: Kind, x: unknown) => (x == null ? '' : k === 'tags' ? (x as string[]).join(', ') : k === 'money' ? centsToInput(x as number) : String(x));

/**
 * Renders a list of field definitions. Numbers stay as typed text until submit,
 * then become cents or numbers, so nothing is silently rounded while typing.
 */
export function FieldForm({ id, fields, initial, onSubmit, onDirty, onChange }: { id: string; fields: FieldDef[]; initial: V; onSubmit: (v: V) => Promise<void>; onDirty?: () => void; onChange?: (k: string, v: V, d: Data) => V }) {
  const d = useData();
  const ref = useRef<HTMLFormElement>(null);
  const [v, setV] = useState<V>(() => ({ ...Object.fromEntries(fields.filter((f) => kindOf(f, initial) !== 'check').map((f) => [f.k, ''])), ...initial, ...Object.fromEntries(fields.filter((f) => isNum(kindOf(f, initial)) || f.kind === 'tags').map((f) => [f.k, toText(kindOf(f, initial), initial[f.k])])) }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const visible = useMemo(() => fields.filter((f) => f.show?.(v, d) ?? true), [fields, v, d]);

  const set = (k: string, x: unknown) => {
    onDirty?.();
    setErrors(({ [k]: _, ...rest }) => rest);
    setV((old) => { const n = { ...old, [k]: x }; return onChange?.(k, n, d) ?? n; });
  };
  async function submit(e: FormEvent) {
    e.preventDefault(); e.stopPropagation();
    const out: V = { ...v }, bad: Record<string, string> = {};
    for (const f of fields) {
      const k = kindOf(f, v);
      if (k === 'tags') { out[f.k] = [...new Set(String(v[f.k] ?? '').split(/[,،]/).map((x) => x.trim()).filter(Boolean))]; continue; }
      if (!isNum(k)) continue;
      const s = String(v[f.k] ?? '').trim();
      if (!s) { out[f.k] = f.nullable ? null : 0; if (f.required) bad[f.k] = `${f.label} is required`; continue; }
      const n = k === 'money' ? parseMoney(s) : /^-?\d+(\.\d+)?$/.test(s) && (k === 'number' || !s.includes('.')) ? Number(s) : null;
      if (n == null) bad[f.k] = k === 'money' ? 'Enter an amount such as 1250.50' : k === 'int' ? 'Enter a whole number' : 'Enter a number';
      else out[f.k] = n;
    }
    try {
      if (Object.keys(bad).length) throw new ValidationError(bad);
      await onSubmit(out);
    } catch (err) {
      if (!(err instanceof ValidationError)) { toast.error((err as Error).message); return; }
      setErrors(err.errors);
      const known = visible.find((f) => err.errors[f.k]);
      if (known) requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
      else toast.error(err.message);
    }
  }
  return (
    <form id={id} ref={ref} onSubmit={submit} noValidate className="grid gap-x-4 gap-y-3.5 md:grid-cols-2">
      {visible.map((f) => {
        const kind = kindOf(f, v);
        const hint = typeof f.hint === 'function' ? f.hint(v, d) : f.hint;
        if (kind === 'check') return (
          <label key={f.k} className="flex min-h-11 items-center gap-2.5 md:col-span-2 md:min-h-8"><input type="checkbox" checked={!!v[f.k]} onChange={(e) => set(f.k, e.target.checked)} className="size-5 accent-(--gold)" />{f.label}</label>
        );
        return (
          <Field key={f.k} label={f.label} required={f.required} error={errors[f.k]} hint={hint} className={f.full ? 'md:col-span-2' : ''}>
            {(p) => {
              const common = { ...p, name: f.k, className: 'input', value: v[f.k] ?? '', 'aria-required': f.required, onChange: (e: { target: { value: string } }) => set(f.k, e.target.value) };
              if (kind === 'textarea') return <textarea {...common} rows={f.k === 'coverLetter' || f.k === 'body' ? 8 : 3} dir="auto" />;
              if (kind === 'select') { const o = typeof f.options === 'function' ? f.options(v) : f.options ?? []; return <select {...common}>{o.map((x) => <option key={x}>{x}</option>)}</select>; }
              if (kind === 'ref') return (
                <div className="flex gap-1.5">
                  <select {...common} className="input min-w-0 flex-1"><option value="">None</option>{f.rows!(d, v).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
                  {(f.table === 'clients' || f.table === 'projects') && <IconButton label={`New ${f.label.toLowerCase()}`} icon={Plus} className="border border-line-2" onClick={() => openForm(f.table!, { defaults: f.table === 'projects' ? { clientId: v.clientId ?? '' } : {}, onSaved: (nid) => set(f.k, nid) })} />}
                </div>
              );
              if (kind === 'image') return (
                <div className="flex items-center gap-3">
                  {v[f.k] && <img src={imageSrc(v[f.k])} alt="" className="h-16 w-28 rounded border object-cover" />}
                  <Button id={p.id} icon={ImagePlus} onClick={async () => { const file = await pickFile('image/png,image/jpeg,image/webp,image/gif'); if (file) try { set(f.k, await readImage(file)); } catch (e) { toast.error((e as Error).message); } }}>{v[f.k] ? 'Replace' : 'Choose image'}</Button>
                  {v[f.k] && <IconButton label="Remove image" icon={Trash2} onClick={() => set(f.k, '')} />}
                </div>
              );
              if (kind === 'money') return <div className="relative"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-mute" aria-hidden>{currencySign()}</span><input {...common} inputMode="decimal" autoComplete="off" className="input num !pl-7" /></div>;
              const type = kind === 'int' || kind === 'number' ? 'text' : kind === 'url' ? 'url' : kind === 'tags' ? 'text' : kind;
              return <input {...common} type={type} inputMode={kind === 'number' ? 'decimal' : undefined} autoComplete="off" dir={kind === 'text' || kind === 'tags' ? 'auto' : undefined} placeholder={kind === 'url' ? 'https://' : undefined} className={cx('input', isNum(kind) && 'num')} />;
            }}
          </Field>
        );
      })}
    </form>
  );
}
