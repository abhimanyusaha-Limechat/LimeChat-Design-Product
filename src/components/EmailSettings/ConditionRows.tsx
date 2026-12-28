/** The rows of a condition step, joined by "and", with remove and add buttons. */
import { Fragment, type ReactNode } from 'react';
import { Button } from 'arceus';
import { Icon } from '../icons';

export function ConditionRows<T extends { id: string }>({
  conditions,
  onChange,
  onAdd,
  renderRow,
}: {
  conditions: T[];
  onChange: (next: T[]) => void;
  onAdd: () => void;
  renderRow: (condition: T, replace: (next: T) => void) => ReactNode;
}) {
  return (
    <>
      {conditions.map((condition, index) => (
        <Fragment key={condition.id}>
          {index > 0 && <span className="lc-es__and">and</span>}
          <div className="lc-es__condition" role="group" aria-label={`Condition ${index + 1}`}>
            {renderRow(condition, (next) => onChange(conditions.map((c) => (c.id === condition.id ? next : c))))}
            <button
              type="button"
              className="lc-es__icon-btn"
              aria-label={`Remove condition ${index + 1}`}
              onClick={() => onChange(conditions.filter((c) => c.id !== condition.id))}
            >
              <Icon name="trash" width={16} height={16} />
            </button>
          </div>
        </Fragment>
      ))}
      <Button variant="subtle" color="primary" size="xs" leftSection={<Icon name="plus" width={14} height={14} />} onClick={onAdd}>
        Add condition
      </Button>
    </>
  );
}
