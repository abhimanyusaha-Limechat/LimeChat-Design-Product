import type { KeyboardEvent, PointerEvent } from 'react';

interface Reader {
  /** Names the chart, e.g. "Sales by day". */
  label: string;
  count: number;
  /** What is being read, as an index; null when nothing is. */
  active: number | null;
  /** Where the keyboard starts: the latest real figure. */
  latest: number;
  onActive: (index: number | null) => void;
  /** One figure in a sentence, for screen readers. */
  describe: (index: number) => string;
  /** `points` sit on the edges of the plot (a line); `slots` fill it (columns). */
  layout: 'points' | 'slots';
}

/** Reads a chart one figure at a time, by pointing at it or with the arrow keys once focused. */
export function readerProps({ label, count, active, latest, onActive, describe, layout }: Reader) {
  const at = active ?? latest;
  const go = (index: number) => onActive(Math.min(count - 1, Math.max(0, index)));
  const pick = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const share = (e.clientX - box.left) / box.width;
    go(layout === 'points' ? Math.round(share * (count - 1)) : Math.floor(share * count));
  };
  return {
    role: 'slider',
    tabIndex: 0,
    'aria-label': label,
    'aria-valuemin': 1,
    'aria-valuemax': count,
    'aria-valuenow': at + 1,
    'aria-valuetext': describe(at),
    onPointerMove: pick,
    onPointerDown: pick,
    onPointerLeave: () => onActive(null),
    onFocus: () => onActive(at),
    onBlur: () => onActive(null),
    onKeyDown: (e: KeyboardEvent) => {
      const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: count - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
    },
  };
}
