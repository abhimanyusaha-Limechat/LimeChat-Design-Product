import type { HTMLAttributes, ReactNode } from 'react';
import { Tooltip } from '../Tooltip';
import type { IconName } from '../iconPaths';
import { Icon } from '../icons';

interface ActionRowProps extends Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> {
  icon: IconName;
  title: string;
  note: ReactNode;
  /** A figure beside the button. */
  children?: ReactNode;
  /** What the row's button does, as its name and tooltip. */
  label: string;
  onAct: () => void;
}

/** One thing to act on: the cards' shared row. */
export function ActionRow({ icon, title, note, children, label, onAct, ...row }: ActionRowProps) {
  return (
    // The whole row acts; keyboards use the button inside, whose click lands here too.
    // Not a stretched overlay, so each part of the row can still be inspected and annotated.
    <li
      {...row}
      onClick={(event) => {
        const target = event.target as Element;
        // A tooltip is portalled out of the row, but its clicks still bubble here through React.
        // A prevented click belongs to someone else: the annotation tool picking this row.
        if (event.defaultPrevented) return;
        if (event.currentTarget.contains(target) && !target.closest('.lc-mh__info')) onAct();
      }}
    >
      <span className="lc-mh__chip lc-mh__action-icon" aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <div>
        <h3>{title}</h3>
        <p className="lc-mh__muted">{note}</p>
      </div>
      {children}
      <Tooltip label={label}>
        <button type="button" className="lc-mh__pill" aria-label={label}>
          <Icon name="arrow-right" size={16} />
        </button>
      </Tooltip>
    </li>
  );
}
