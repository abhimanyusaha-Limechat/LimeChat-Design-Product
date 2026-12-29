import type { CsatConfig, CsatConfigType } from './csatConfigs';

export interface CsatTarget {
  id: string;
  /** Unique within its type: the picker and the list show it. */
  label: string;
  /** An inbox's channel. */
  type?: string;
}

export type CsatTargets = Record<CsatConfigType, CsatTarget[]>;

/** Rows as targets. Two with the same name are told apart by their detail, such as an agent's email. */
export const toTargets = (rows: { id: string; name: string; detail?: string; type?: string }[]): CsatTarget[] => {
  const count = new Map<string, number>();
  for (const { name } of rows) count.set(name, (count.get(name) ?? 0) + 1);
  return rows.map(({ id, name, detail, type }) => ({ id, type, label: count.get(name)! > 1 && detail ? `${name} (${detail})` : name }));
};

/** The targets `config` is assigned to that still exist: a deleted agent's id can linger on it. */
export const assignedTargets = (config: CsatConfig, targets: CsatTargets) =>
  targets[config.type].filter((t) => config.targets.includes(t.id));
