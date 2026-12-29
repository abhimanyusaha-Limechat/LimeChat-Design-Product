/** WhatsApp's three template categories, behind an "All" tab, in the order the drawer shows them. */
export const TEMPLATE_FILTERS = ['All', 'Marketing', 'Utility', 'Authentication'] as const;

export type TemplateFilter = (typeof TEMPLATE_FILTERS)[number];

/**
 * A Slack-style filter at the start of the search: "in:utility order", or just the tab's name,
 * "utility order". With "in:" the first letters are enough, as long as they fit one tab.
 * `rest` is what is left to search for.
 */
export function parseSearch(text: string): { filter?: TemplateFilter; rest: string } {
  const match = /^(in:\s*)?([a-z]*)(\s+|$)/i.exec(text);
  if (!match) return { rest: text };
  const [typed, modifier, word] = match;
  const wanted = word.toLowerCase();
  const found = TEMPLATE_FILTERS.filter((filter) =>
    // Bare "all" is an ordinary word to search for; only "in:all" names that tab.
    modifier ? filter.toLowerCase().startsWith(wanted) : filter !== 'All' && filter.toLowerCase() === wanted,
  );
  if (found.length === 1) return { filter: found[0], rest: text.slice(typed.length) };
  // "in:" or "in:a" is still being typed: keep showing everything until it names one tab.
  return { rest: modifier && found.length > 1 && typed === text ? '' : text };
}

/** Meta's API sends categories in capitals. A missing or unrecognised one is listed under "All" only. */
export function inCategory<T extends { category?: string }>(options: T[], filter: TemplateFilter): T[] {
  const wanted = filter.toLowerCase();
  return filter === 'All' ? options : options.filter((option) => option.category?.toLowerCase() === wanted);
}

/** The tab `step` places along, wrapping at both ends. */
export function stepFilter(current: TemplateFilter, step: 1 | -1): TemplateFilter {
  const count = TEMPLATE_FILTERS.length;
  return TEMPLATE_FILTERS[(TEMPLATE_FILTERS.indexOf(current) + step + count) % count];
}
