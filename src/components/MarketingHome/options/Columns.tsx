/** One measure as columns from zero, each with a mark where the period before it stood. */
import { readerProps } from './reader';

export interface Column {
  /** "Day 14", or "Days 11–20". */
  label: string;
  value: number;
  previous: number;
  projected: boolean;
}

/** Round steps that reach `max` in at most five gridlines above zero. */
export function ticksFor(max: number) {
  if (max <= 0) return [0, 1];
  const size = 10 ** Math.floor(Math.log10(max));
  const step = size * ([0.2, 0.25, 0.5, 1].find((s) => max / (size * s) <= 5) ?? 2);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

interface ColumnsProps {
  label: string;
  columns: Column[];
  format: (n: number) => string;
  active: number | null;
  onActive: (index: number | null) => void;
  /** Names the marks, e.g. "the same days last month". */
  comparedWith: string;
}

export function Columns({ label, columns, format, active, onActive, comparedWith }: ColumnsProps) {
  const ticks = ticksFor(Math.max(...columns.flatMap((c) => [c.value, c.previous])));
  const height = (n: number) => `${(n / ticks[ticks.length - 1]) * 100}%`;
  const latest = columns.filter((c) => !c.projected).length - 1;
  const shown = active === null ? null : columns[active];
  const name = (c: Column) => `${c.label}${c.projected ? ', projected' : ''}`;
  // Every column when they are few; otherwise the first, every tenth, and the last.
  const named = (i: number) => columns.length < 12 || i === 0 || (i + 1) % 10 === 0;

  return (
    <div className="lc-mho-cols">
      <div
        className="lc-mho-cols__plot"
        data-few={columns.length < 12}
        {...readerProps({
          label,
          count: columns.length,
          active,
          latest,
          onActive,
          describe: (i) => `${name(columns[i])}, ${format(columns[i].value)}, against ${format(columns[i].previous)} for ${comparedWith}`,
          layout: 'slots',
        })}
      >
        {ticks.map((t) => (
          <span key={t} className="lc-mho-cols__tick" style={{ bottom: height(t) }} aria-hidden="true">
            <span>{format(t)}</span>
          </span>
        ))}
        {columns.map((c, i) => (
          <div key={c.label} className="lc-mho-cols__slot" data-projected={c.projected} data-dim={active !== null && active !== i} aria-hidden="true">
            <i style={{ height: height(c.value) }} />
            <b style={{ bottom: height(c.previous) }} />
            {named(i) && <span>{i === latest && latest < columns.length - 1 ? 'Today' : c.label}</span>}
          </div>
        ))}
        {shown && active !== null && (
          <div className="lc-mho-cols__tip" data-flip={active > columns.length * 0.6} style={{ left: `${((active + 0.5) / columns.length) * 100}%` }} aria-hidden="true">
            <span>{name(shown)}</span>
            <strong>{format(shown.value)}</strong>
            <span>{format(shown.previous)} before</span>
          </div>
        )}
      </div>
    </div>
  );
}
