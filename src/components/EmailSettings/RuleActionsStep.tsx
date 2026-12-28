/** The last step of the rule form: what happens when everything above is true. */
import { useId, type ReactNode } from 'react';
import { Checkbox, Select } from 'arceus';
import { RULE_FIELDS, RULE_LABELS } from '../../data/emailDemo';
import type { RuleActions } from './autoMergeRules';
import { VariableField } from './VariableField';

function Action({
  label,
  hint,
  checked,
  disabled,
  onToggle,
  children,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: (on: boolean) => void;
  children?: ReactNode;
}) {
  const hintId = useId();
  return (
    <div className="lc-es__action">
      <Checkbox
        label={label}
        checked={checked}
        disabled={disabled}
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) => onToggle(e.currentTarget.checked)}
      />
      {hint && <p id={hintId} className="lc-es__hint lc-es__action-body">{hint}</p>}
      {checked && children && <div className="lc-es__action-body">{children}</div>}
    </div>
  );
}

export function RuleActionsStep({
  actions,
  aiNames,
  onChange,
}: {
  actions: RuleActions;
  aiNames: string[];
  onChange: (next: RuleActions) => void;
}) {
  const set = (patch: Partial<RuleActions>) => onChange({ ...actions, ...patch });
  const target = actions.merge ? 'main ticket' : 'new ticket';

  return (
    <>
      <Action
        label="Merge into the existing ticket"
        hint="The existing ticket stays the main ticket. The new one is closed and linked to it. A merge can't be undone."
        checked={actions.merge}
        onToggle={(merge) => set({ merge, pointerEmail: merge && actions.pointerEmail })}
      />
      <Action
        label="Send the customer a pointer email"
        hint={
          actions.merge
            ? 'Replies to the new email with “We\'re handling this under ticket #main”.'
            : 'Only available with a merge.'
        }
        checked={actions.pointerEmail}
        disabled={!actions.merge}
        onToggle={(pointerEmail) => set({ pointerEmail })}
      />
      <p className="lc-es__hint lc-es__action-target">
        {actions.merge
          ? 'With a merge, these go on the main ticket:'
          : 'Without a merge, these go on the new ticket, which then starts normally:'}
      </p>
      <Action label="Add a label" checked={actions.label !== null} onToggle={(on) => set({ label: on ? '' : null })}>
        <Select
          aria-label={`Label to add to the ${target}`}
          data={RULE_LABELS}
          searchable
          allowDeselect={false}
          placeholder="Pick a label"
          value={actions.label || null}
          onChange={(label) => set({ label: label ?? '' })}
        />
      </Action>
      <Action
        label="Set a custom field"
        checked={actions.field !== null}
        onToggle={(on) => set({ field: on ? { id: '', value: '' } : null })}
      >
        {actions.field && (
          <div className="lc-es__field-action">
            <Select
              aria-label="Custom field to set"
              data={RULE_FIELDS.map((f) => ({ value: f.id, label: f.name }))}
              searchable
              allowDeselect={false}
              placeholder="Pick a field"
              value={actions.field.id || null}
              onChange={(id) => set({ field: { id: id ?? '', value: actions.field?.value ?? '' } })}
            />
            <VariableField
              ariaLabel="Field value"
              placeholder="Text or a variable"
              aiNames={aiNames}
              value={actions.field.value}
              onChange={(value) => set({ field: { id: actions.field?.id ?? '', value } })}
            />
          </div>
        )}
      </Action>
      <Action label="Add a private note" checked={actions.note !== null} onToggle={(on) => set({ note: on ? '' : null })}>
        <VariableField
          ariaLabel="Private note"
          rows={2}
          placeholder="Only agents see this"
          aiNames={aiNames}
          value={actions.note ?? ''}
          onChange={(note) => set({ note })}
        />
      </Action>
    </>
  );
}
