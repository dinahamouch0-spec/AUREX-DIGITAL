/**
 * Record-shape migrations. To change a shape:
 *   1. bump SCHEMA_VERSION in domain/schema.ts
 *   2. add an entry here keyed by the version it upgrades FROM
 * The same path upgrades the live database and older backup files. New optional
 * fields need no migration, because schema defaults fill them in.
 */
import { SCHEMA_VERSION } from '@/domain/schema';

export type Raw = Record<string, unknown[]>;
export type Migrations = Record<number, (d: Raw) => Raw>;

/** The ten starting portfolio pieces, confirmed as published on the Upwork profile. */
export const ON_UPWORK = ['aurex-digital', 'the-next-move', 'ya7kayti', 'cozy-life', 'the-beauty-drop', 'nexora', 'berberine', 'apple-cider-vinegar', 'verdanza', 'demoizelle'].map((s) => `por_${s}`);

export const migrations: Migrations = {
  // 1 to 2: portfolio records gain upworkProfile. Classification and permission are left as they were.
  1: (d) => ({ ...d, portfolio: (d.portfolio ?? []).map((p) => (ON_UPWORK.includes((p as { id: string }).id) ? { upworkProfile: 'Published', ...(p as object) } : p)) }),
};

export function migrate(data: Raw, from: number, steps: Migrations = migrations, target = SCHEMA_VERSION): Raw {
  let d = data;
  for (let v = from; v < target; v++) {
    const step = steps[v];
    if (!step) throw new Error(`There is no upgrade path from data version ${v}.`);
    d = step(d);
  }
  return d;
}
