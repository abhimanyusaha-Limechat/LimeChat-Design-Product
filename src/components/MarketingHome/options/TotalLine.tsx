/**
 * A running total against the period before it, from zero: this period in green, the one before
 * in grey, projected days dashed. The lines are named at their ends, so there is no legend.
 */
import type { ReactNode } from 'react';
import { readerProps } from './reader';

interface TotalLineProps {
  label: string;
  values: number[];
  previous: number[];
  /** How many of `values` have happened; the rest are projected. */
  actual: number;
  active: number | null;
  onActive: (index: number | null) => void;
  describe: (index: number) => string;
  /** The name of each line, beside its last point. */
  end: ReactNode;
  previousEnd: ReactNode;
}

export function TotalLine({ label, values, previous, actual, active, onActive, describe, end, previousEnd }: TotalLineProps) {
  const count = values.length;
  const last = count - 1;
  const max = Math.max(...values, ...previous);
  const left = (i: number) => `${(i / last) * 100}%`;
  const height = (n: number) => (n / max) * 100;
  const path = (list: number[], from = 0) => list.map((n, i) => `${from + i},${100 - height(n)}`).join(' ');
  const now = active ?? actual - 1;
  const days = [0, 1, 2, 3].map((n) => Math.round((n * count) / 3) - (n ? 1 : 0));

  // The higher name sits on its line; the other keeps a line's height below it.
  const names = [
    { value: values[last], name: end, quiet: false },
    { value: previous[last], name: previousEnd, quiet: true },
  ].sort((a, b) => b.value - a.value);
  const top = (n: number) => `${100 - height(n)}%`;

  return (
    <div className="lc-mho-line">
      <div className="lc-mho-line__plot" {...readerProps({ label, count, active, latest: actual - 1, onActive, describe, layout: 'points' })}>
        <svg viewBox={`0 0 ${last} 100`} preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`0,100 ${path(values.slice(0, actual))} ${actual - 1},100`} />
          <polyline data-line="previous" points={path(previous)} />
          <polyline data-line="projected" points={path(values.slice(actual - 1), actual - 1)} />
          <polyline points={path(values.slice(0, actual))} />
        </svg>
        {active !== null && (
          <span className="lc-mho-line__cursor" style={{ left: left(active) }}>
            <span data-flip={active > last * 0.8}>Day {active + 1}</span>
          </span>
        )}
        <span className="lc-mho-line__dot" data-quiet="true" style={{ left: left(now), bottom: `${height(previous[now])}%` }} />
        <span className="lc-mho-line__dot" data-projected={now >= actual} style={{ left: left(now), bottom: `${height(values[now])}%` }} />
      </div>
      <div className="lc-mho-line__names">
        {names.map(({ value, name, quiet }, i) => (
          <p key={String(quiet)} data-quiet={quiet} style={{ top: i === 0 ? top(value) : `max(${top(value)}, ${top(names[0].value)} + 22px)` }}>
            {name}
          </p>
        ))}
      </div>
      <div className="lc-mho__days" aria-hidden="true">
        {days.map((d) => (
          <span key={d} style={{ left: left(d) }}>
            {d + 1 === actual && actual < count ? 'Today' : `Day ${d + 1}`}
          </span>
        ))}
      </div>
    </div>
  );
}
