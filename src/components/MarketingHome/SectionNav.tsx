const SECTIONS = [
  { id: 'overall', label: 'Overall' },
  { id: 'broadcast', label: 'Broadcast' },
  { id: 'campaigns', label: 'Campaigns' },
  { id: 'wallet', label: 'Wallet' },
];

/**
 * Jumps to a part of the homepage, which marks itself with `data-section`. The hash is the app's
 * navigation state, so these are buttons that scroll rather than links.
 * ponytail: the highlight follows clicks, not scrolling; add a scroll spy if that reads wrong.
 */
export function SectionNav({ active, onOpen }: { active: string; onOpen: (id: string) => void }) {
  return (
    <nav className="lc-mh-nav" aria-label="Homepage sections">
      {SECTIONS.map((section) => (
        <button key={section.id} type="button" aria-current={section.id === active ? 'true' : undefined} onClick={() => onOpen(section.id)}>
          {section.label}
        </button>
      ))}
    </nav>
  );
}
