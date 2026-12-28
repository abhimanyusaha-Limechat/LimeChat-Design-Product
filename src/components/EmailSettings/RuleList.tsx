/** Auto-merge's rule list: order, On/Off, edit and delete. Every change applies at once. */
import { useState } from 'react';
import { Button, Modal, Switch, Tooltip } from 'arceus';
import { RULE_FIELDS } from '../../data/emailDemo';
import { ActionMenu } from '../Menu';
import { Icon } from '../icons';
import { describeRule, type AutoMergeRule } from './autoMergeRules';
import { ReorderList } from './ReorderList';

export interface RuleListProps {
  rules: AutoMergeRule[];
  onMove: (from: number, to: number) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

function RuleSwitch({ rule, onToggle }: { rule: AutoMergeRule; onToggle: () => void }) {
  const control = (
    <Switch
      size="sm"
      checked={rule.enabled}
      disabled={!!rule.offReason}
      aria-label={`${rule.enabled ? 'Turn off' : 'Turn on'} ${rule.name}`}
      onChange={onToggle}
    />
  );
  return rule.offReason ? (
    <Tooltip label="Edit the rule to use it again">
      <span>{control}</span>
    </Tooltip>
  ) : (
    control
  );
}

export function RuleList({ rules, onMove, onToggle, onEdit, onDelete, onAdd }: RuleListProps) {
  const [deleting, setDeleting] = useState<AutoMergeRule | null>(null);

  if (rules.length === 0)
    return (
      <div className="lc-es__card lc-es__first-run">
        <h2 className="lc-es__title">No auto-merge rules yet</h2>
        <p className="lc-es__hint">
          A rule merges a new email into the customer's open ticket about the same issue, before the bot or an agent sees it.
        </p>
        <Button size="sm" leftSection={<Icon name="plus" />} onClick={onAdd}>Add a rule</Button>
      </div>
    );

  return (
    <div data-anchor="auto-merge-rule-list">
      <p className="lc-es__list-hint">
        <Icon name="info-circle" width={16} height={16} />
        Rules are checked from top to bottom. The first one that matches runs; the rest are skipped.
      </p>
      <ReorderList
        ariaLabel="Auto-merge rules"
        items={rules}
        onMove={onMove}
        renderContent={(rule) => {
          const summary = rule.offReason ?? describeRule(rule, RULE_FIELDS);
          return (
            <>
              <button type="button" className="lc-es__rule-name" onClick={() => onEdit(rule.id)}>{rule.name}</button>
              <p className="lc-es__rule-summary" data-problem={rule.offReason ? true : undefined} title={summary}>{summary}</p>
            </>
          );
        }}
        renderActions={(rule) => (
          <>
            <RuleSwitch rule={rule} onToggle={() => onToggle(rule.id)} />
            <ActionMenu
              ariaLabel={`Actions for ${rule.name}`}
              // The trigger takes its name from the tooltip.
              tooltip={`Actions for ${rule.name}`}
              icon={<Icon name="dots-vertical" />}
              items={[
                { label: 'Edit', onClick: () => onEdit(rule.id) },
                { label: 'Delete', danger: true, onClick: () => setDeleting(rule) },
              ]}
            />
          </>
        )}
      />
      <Modal centered opened={deleting !== null} onClose={() => setDeleting(null)} title="Delete rule" size={420}>
        <p className="lc-es__modal-text">
          Delete “{deleting?.name}”? New emails will no longer be checked against it. Tickets it already merged stay merged.
        </p>
        <Modal.Footer>
          <Button variant="default" color="gray" size="sm" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button
            variant="filled"
            color="red"
            size="sm"
            onClick={() => {
              if (deleting) onDelete(deleting.id);
              setDeleting(null);
            }}
          >
            Delete rule
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
