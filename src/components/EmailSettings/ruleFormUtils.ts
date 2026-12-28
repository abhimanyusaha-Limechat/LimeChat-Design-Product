/** An id not used by any of `items`; ids only need to be unique within one rule. */
export function nextLocalId(prefix: string, items: readonly { id: string }[]): string {
  let n = items.length + 1;
  while (items.some((item) => item.id === `${prefix}${n}`)) n += 1;
  return `${prefix}${n}`;
}

/** Select options from a value → label table. */
export const optionsOf = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));
