/**
 * ReorderList — a numbered list whose order matters, reordered by dragging a row's handle or with
 * the arrow keys on it. Shared by Inbox priority and the auto-merge rule list. Rows must all be the
 * same height (`useDragReorder` measures one).
 */
import { useState, type ReactNode } from 'react';
import { useDragReorder } from '../BotTemplatesTable/useDragReorder';
import { Icon } from '../icons';

export interface ReorderListProps<T extends { id: string; name: string }> {
  ariaLabel: string;
  items: T[];
  onMove: (from: number, to: number) => void;
  renderContent: (item: T) => ReactNode;
  /** Right-aligned controls, e.g. a switch and a menu. */
  renderActions?: (item: T) => ReactNode;
}

export function ReorderList<T extends { id: string; name: string }>({
  ariaLabel,
  items,
  onMove,
  renderContent,
  renderActions,
}: ReorderListProps<T>) {
  const [announcement, setAnnouncement] = useState('');
  const { draggingId, dragOffset, handleProps } = useDragReorder(items.length, (from, to) => {
    onMove(from, to);
    setAnnouncement(`${items[from].name}, moved to position ${to + 1} of ${items.length}`);
  });

  return (
    <>
      <div role="table" aria-label={ariaLabel} className="lc-es__list">
        {items.map((item, index) => (
          <div
            key={item.id}
            role="row"
            className="lc-es__list-row"
            data-dragging={item.id === draggingId || undefined}
            style={item.id === draggingId ? { translate: `0 ${dragOffset}px` } : undefined}
          >
            <div role="cell" className="lc-es__list-order">
              <button
                type="button"
                className="lc-es__drag-handle"
                aria-label={`Reorder ${item.name}, position ${index + 1} of ${items.length}. Use the up and down arrow keys to move.`}
                {...handleProps(item.id, index)}
              >
                <Icon name="grip" />
              </button>
              <span className="lc-es__number-badge" aria-hidden="true">{index + 1}</span>
            </div>
            <div role="cell" className="lc-es__list-content">{renderContent(item)}</div>
            {renderActions && <div role="cell" className="lc-es__list-actions">{renderActions(item)}</div>}
          </div>
        ))}
      </div>
      <p className="lc-es__sr-only" aria-live="polite">{announcement}</p>
    </>
  );
}
