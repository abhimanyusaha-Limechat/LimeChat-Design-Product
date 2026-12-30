import { Select } from 'arceus';

export interface CascadingOption {
  value: string;
  label: string;
  /** Next-level options. */
  children?: CascadingOption[];
}

export interface CascadingSelectProps {
  /** Names the first level. */
  label: string;
  /** Names the levels below the first, outermost first, e.g. `['Sub-category', 'Reason']`. */
  levelLabels?: string[];
  /** For callers that draw their own label; the names are still there for screen readers. */
  hideLabels?: boolean;
  options: CascadingOption[];
  /** The value picked at each level, outermost first. */
  path: string[];
  onChange: (path: string[]) => void;
  /** Show every level from the start, each disabled until the one above is filled. By default a level appears only then. */
  showAllLevels?: boolean;
  className?: string;
}

const depthOf = (options: CascadingOption[]): number =>
  options.length === 0 ? 0 : 1 + Math.max(...options.map((o) => depthOf(o.children ?? [])));

/** Chained dropdowns: picking an option fills the next one with its children. */
export function CascadingSelect({
  label,
  levelLabels = [],
  hideLabels = false,
  options,
  path,
  onChange,
  showAllLevels = false,
  className,
}: CascadingSelectProps) {
  // The options to choose from at each level the path has reached.
  const levels = [options];
  for (const value of path) {
    const children = levels[levels.length - 1].find((o) => o.value === value)?.children;
    if (!children?.length) break;
    levels.push(children);
  }
  const shown = showAllLevels ? depthOf(options) : levels.length;

  return (
    <div className={className}>
      {Array.from({ length: shown }, (_, i) => {
        const levelOptions = levels[i] ?? [];
        const name = i === 0 ? label : (levelLabels[i - 1] ?? `${label} level ${i + 1}`);
        // The level above is filled, but nothing sits beneath that choice.
        const deadEnd = i > 0 && !levels[i] && path.length >= i;
        return (
          <Select
            // Remount a level when a level above it changes, so it never shows a stale choice.
            key={`${i}:${path.slice(0, i).join('/')}`}
            size="sm"
            {...(hideLabels ? { 'aria-label': name } : { label: name })}
            placeholder={deadEnd ? 'No options' : hideLabels ? 'Select…' : `Select ${name.toLowerCase()}`}
            disabled={levelOptions.length === 0}
            data={levelOptions.map((o) => ({ value: o.value, label: o.label }))}
            value={path[i] ?? null}
            onChange={(v) => onChange([...path.slice(0, i), ...(v ? [v] : [])])}
          />
        );
      })}
    </div>
  );
}
