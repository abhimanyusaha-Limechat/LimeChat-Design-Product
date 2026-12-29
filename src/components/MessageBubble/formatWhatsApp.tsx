import type { ReactNode } from 'react';

const TAGS = { '*': 'strong', _: 'em', '~': 's' } as const;

// A marker only counts when it hugs the text on the inside and isn't glued to a word on the outside,
// so `snake_case` and `2*3*4` stay as typed. `**x**` keeps one asterisk each side in bold, which is
// what a customer sees on WhatsApp.
const PATTERN = /```([\s\S]+?)```|(?<![\p{L}\p{N}])([*_~])(?=\S)(.+?)(?<=\S)\2(?!\2|[\p{L}\p{N}])/gu;

/** Renders WhatsApp's `*bold*`, `_italic_`, `~strike~` and ```` ```mono``` ```` markers as elements. */
export function formatWhatsApp(text: string, used = ''): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(PATTERN)) {
    const [whole, mono, marker, inner] = match;
    // A marker already applied by an outer pass is literal text inside it.
    if (marker && used.includes(marker)) continue;
    out.push(text.slice(last, match.index));
    if (mono !== undefined) {
      out.push(<code key={match.index}>{mono}</code>);
    } else {
      const Tag = TAGS[marker as keyof typeof TAGS];
      out.push(<Tag key={match.index}>{formatWhatsApp(inner, used + marker)}</Tag>);
    }
    last = match.index + whole.length;
  }
  out.push(text.slice(last));
  return out;
}
