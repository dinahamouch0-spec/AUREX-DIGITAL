import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { Button, cx, useIsMobile } from './kit';

export interface Col<T> { key: string; label: string; cell: (r: T) => ReactNode; sort?: (r: T) => string | number; right?: boolean; /** Hidden in the compact mobile row. */ wide?: boolean }

/** A sortable table on desktop; the same data as stacked, tappable rows on a phone. The first column is the title. */
export function DataTable<T extends { id: string }>({ rows, cols, onOpen, actions, empty, initialSort, caption }: { rows: T[]; cols: Col<T>[]; onOpen?: (r: T) => void; actions?: (r: T) => ReactNode; empty: ReactNode; initialSort?: [string, 1 | -1]; caption: string }) {
  const [sort, setSort] = useState<[string, 1 | -1] | null>(initialSort ?? null);
  const [limit, setLimit] = useState(50);
  const mobile = useIsMobile();
  const sorted = useMemo(() => {
    const c = sort && cols.find((x) => x.key === sort[0]);
    if (!c?.sort) return rows;
    return [...rows].sort((a, b) => {
      const x = c.sort!(a), y = c.sort!(b);
      // Blanks always sink, whichever way the column is sorted.
      if (x === '' || y === '') return x === y ? 0 : x === '' ? 1 : -1;
      return (typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y)) * sort![1];
    });
  }, [rows, cols, sort]);
  if (!rows.length) return <div className="rounded-2xl border bg-card shadow-(--lift)">{empty}</div>;
  const shown = sorted.slice(0, limit);
  const sortable = cols.filter((c) => c.sort);
  const more = rows.length > limit && <div className="flex items-center justify-center gap-3 border-t p-3 text-[13px] text-mute">Showing {limit} of {rows.length}<Button size="sm" onClick={() => setLimit(limit + 100)}>Show more</Button></div>;

  if (mobile) {
    const [first, ...rest] = cols;
    return (
      <div className="overflow-hidden rounded-2xl border bg-card shadow-(--lift)">
        {sortable.length > 1 && (
          <label className="flex items-center gap-2 border-b px-4 py-1 text-[13px] text-mute">Sort by
            <select className="min-h-11 flex-1 bg-transparent text-text" value={sort ? `${sort[0]}:${sort[1]}` : ''} onChange={(e) => { const [k, d] = e.target.value.split(':'); setSort(k ? [k, Number(d) as 1 | -1] : null); }}>
              <option value="">Default</option>
              {sortable.flatMap((c) => [<option key={c.key + 1} value={`${c.key}:1`}>{c.label}, ascending</option>, <option key={c.key + -1} value={`${c.key}:-1`}>{c.label}, descending</option>])}
            </select>
          </label>
        )}
        <ul>
          {shown.map((r) => (
            <li key={r.id} className="relative flex items-start gap-1 border-t px-4 py-3 first:border-t-0">
              <div className="min-w-0 flex-1">
                <div className="text-[15.5px] font-medium">{onOpen ? <button type="button" className="block w-full max-w-full text-left after:absolute after:inset-0" onClick={() => onOpen(r)}>{first.cell(r)}</button> : first.cell(r)}</div>
                <dl className={cx('mt-1.5 grid gap-x-4 gap-y-1', rest.filter((c) => !c.wide).length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
                  {rest.filter((c) => !c.wide).map((c) => <div key={c.key} className="min-w-0"><dt className="text-[13px] text-mute">{c.label}</dt><dd className="num truncate text-[13.5px]">{c.cell(r)}</dd></div>)}
                </dl>
              </div>
              {actions && <div className="relative z-10 -mr-2 -mt-2">{actions(r)}</div>}
            </li>
          ))}
        </ul>
        {more}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-(--lift)">
      <div className="relative overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b text-[13px] text-mute">
              {cols.map((c) => {
                const on = sort?.[0] === c.key;
                const I = !on ? ChevronsUpDown : sort![1] === 1 ? ArrowUp : ArrowDown;
                return <th key={c.key} scope="col" aria-sort={on ? (sort![1] === 1 ? 'ascending' : 'descending') : undefined} className={cx('whitespace-nowrap px-4 py-2 font-medium', c.right && 'text-right')}>
                  {c.sort ? <button type="button" onClick={() => setSort([c.key, on && sort?.[1] === 1 ? -1 : 1])} className={cx('inline-flex items-center gap-1 rounded hover:text-text', on && 'text-text')}>{c.label}<I size={13} aria-hidden className={on ? '' : 'opacity-50'} /></button> : c.label}
                </th>;
              })}
              {actions && <th className="w-12"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className={cx('border-t transition-colors first:border-t-0', onOpen && 'cursor-pointer hover:bg-raise')} onClick={onOpen && ((e) => { if (!(e.target as HTMLElement).closest('a,button,[role=menu],input,select')) onOpen(r); })}>
                {cols.map((c, i) => <td key={c.key} className={cx('num max-w-72 px-4 py-2.5 align-middle', c.right && 'text-right', i === 0 && 'font-medium')}>{i === 0 && onOpen ? <button type="button" className="text-left" onClick={() => onOpen(r)}>{c.cell(r)}</button> : c.cell(r)}</td>)}
                {actions && <td className="pr-2 text-right">{actions(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more}
    </div>
  );
}
