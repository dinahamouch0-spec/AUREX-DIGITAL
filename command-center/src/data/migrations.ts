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

export const migrations: Migrations = {};

export function migrate(data: Raw, from: number, steps: Migrations = migrations, target = SCHEMA_VERSION): Raw {
  let d = data;
  for (let v = from; v < target; v++) {
    const step = steps[v];
    if (!step) throw new Error(`There is no upgrade path from data version ${v}.`);
    d = step(d);
  }
  return d;
}
