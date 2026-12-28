/** The account's regulator list: full addresses and domains (a domain covers its subdomains). */

const ADDRESS = /^[^\s@]+@([a-z0-9-]+\.)+[a-z]{2,}$/;
const DOMAIN = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

/** Domains anyone can sign up on. Listing one would mark ordinary customers as regulators. */
const PUBLIC_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'ymail.com', 'outlook.com', 'hotmail.com',
  'live.com', 'msn.com', 'icloud.com', 'me.com', 'aol.com', 'rediffmail.com', 'proton.me', 'protonmail.com', 'zoho.com',
]);

export const isPublicDomain = (entry: string) => PUBLIC_DOMAINS.has(entry);

export interface ParsedRegulators {
  added: string[];
  duplicates: string[];
  invalid: string[];
}

/** Splits typed or pasted text into entries, and sorts out what can join `existing`. */
export function parseRegulators(text: string, existing: readonly string[]): ParsedRegulators {
  const result: ParsedRegulators = { added: [], duplicates: [], invalid: [] };
  const seen = new Set(existing);
  for (const raw of text.split(/[\s,;]+/)) {
    // Pasted lists often carry "<name@site.org>" or "@site.org".
    const entry = raw.toLowerCase().replace(/^[<"'(]+|[>"').]+$/g, '').replace(/^@/, '');
    if (!entry) continue;
    if (!ADDRESS.test(entry) && !DOMAIN.test(entry)) result.invalid.push(raw);
    else if (seen.has(entry)) result.duplicates.push(entry);
    else {
      seen.add(entry);
      result.added.push(entry);
    }
  }
  return result;
}
