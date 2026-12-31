/**
 * Combining two edits of one record. `base` is the version both started from.
 * A field only one side changed keeps that change; a field both changed differently is a conflict.
 */
type Obj = Record<string, unknown>;
const STAMPS = ['id', 'createdAt', 'updatedAt'];
export const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Obj, y = b as Obj, keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
};
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const isList = (x: unknown): x is { id: string }[] => Array.isArray(x) && x.every((i) => isObj(i) && typeof i.id === 'string');

function value(base: unknown, mine: unknown, theirs: unknown, path: string, clashes: string[]): unknown {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  if (isObj(base) && isObj(mine) && isObj(theirs)) return fields(base, mine, theirs, clashes, `${path}.`);
  if (isList(base) && isList(mine) && isList(theirs)) {
    const b = new Map(base.map((i) => [i.id, i])), m = new Map(mine.map((i) => [i.id, i])), t = new Map(theirs.map((i) => [i.id, i]));
    const out: unknown[] = [];
    for (const id of new Set([...m.keys(), ...t.keys()])) {
      const [x, y, z] = [b.get(id), m.get(id), t.get(id)];
      if (y && z) out.push(x ? value(x, y, z, path, clashes) : same(y, z) ? y : (clashes.push(path), y));
      else if (!x) out.push(y ?? z); // added on one side
      else if (!same(x, y ?? z)) { clashes.push(path); out.push(y ?? z); } // removed on one side, edited on the other
    }
    return out;
  }
  clashes.push(path);
  return mine;
}
function fields(base: Obj, mine: Obj, theirs: Obj, clashes: string[], prefix = ''): Obj {
  const out: Obj = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    if (!prefix && STAMPS.includes(k)) out[k] = theirs[k];
    else out[k] = value(base[k], k in mine ? mine[k] : theirs[k], theirs[k], prefix + k, clashes);
  }
  return out;
}
export function merge<T extends object>(base: T, mine: T, theirs: T): { record: T; clashes: string[] } {
  const clashes: string[] = [];
  const record = fields(base as Obj, mine as Obj, theirs as Obj, clashes) as T;
  return { record, clashes: [...new Set(clashes)] };
}
