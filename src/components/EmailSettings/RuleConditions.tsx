/** Step 2 of the rule form: compare the new email with the customer's existing ticket. */
import { MultiSelect, NumberInput, Select } from 'arceus';
import { RULE_FIELDS } from '../../data/emailDemo';
import {
  STATUS_LABEL,
  TEXT_FIELD_LABEL,
  TEXT_OPERATOR_LABEL,
  needsValue,
  textFieldLabel,
  type CreatedCondition,
  type RuleCondition,
  type RuleTicketStatus,
  type StatusCondition,
  type TextCondition,
  type TextField,
  type TextOperator,
} from './autoMergeRules';
import { ConditionRows } from './ConditionRows';
import { nextLocalId, optionsOf } from './ruleFormUtils';
import { VariableField } from './VariableField';

const FIELD_OPTIONS = [
  {
    group: 'Existing ticket',
    items: [
      { value: 'status', label: 'Ticket status' },
      { value: 'created', label: 'Ticket created' },
      { value: 'ticket.labels', label: TEXT_FIELD_LABEL['ticket.labels'] },
    ],
  },
  {
    group: 'New email',
    items: (['email.subject', 'email.body', 'email.sender'] as const).map((f) => ({ value: f, label: TEXT_FIELD_LABEL[f] })),
  },
  { group: 'Custom fields', items: RULE_FIELDS.map((f) => ({ value: `field:${f.id}`, label: f.name })) },
];

const TEXT_FIELDS = new Set<string>([...Object.keys(TEXT_FIELD_LABEL), ...RULE_FIELDS.map((f) => `field:${f.id}`)]);
const isTextField = (value: string): value is TextField => TEXT_FIELDS.has(value);

const blankCondition = (id: string): TextCondition => ({ id, kind: 'text', field: 'email.subject', operator: 'contains', value: '' });

/** The condition after picking another field; a text condition keeps its operator and value. */
function withField(condition: RuleCondition, field: string): RuleCondition {
  const { id } = condition;
  if (field === 'status') return { id, kind: 'status', statuses: ['open'], resolvedWithinDays: 7 };
  if (field === 'created') return { id, kind: 'created', amount: 72, unit: 'hours' };
  if (!isTextField(field)) return condition;
  return { ...(condition.kind === 'text' ? condition : blankCondition(id)), field };
}

/** Mantine hands back '' while the box is empty; 0 fails validation the same way. */
const toNumber = (value: string | number) => Number(value) || 0;

function StatusControls({ condition, onChange }: { condition: StatusCondition; onChange: (next: StatusCondition) => void }) {
  return (
    <>
      <span className="lc-es__operator">is any of</span>
      <div className="lc-es__condition-value">
        <MultiSelect
          aria-label="Statuses"
          data={optionsOf(STATUS_LABEL)}
          value={condition.statuses}
          placeholder="Pick statuses"
          onChange={(statuses) => onChange({ ...condition, statuses: statuses as RuleTicketStatus[] })}
        />
        {condition.statuses.includes('resolved') && (
          <div className="lc-es__inline">
            <span>Resolved in the last</span>
            <NumberInput
              aria-label="Resolved in the last, days"
              className="lc-es__number"
              min={1}
              allowDecimal={false}
              value={condition.resolvedWithinDays || ''}
              onChange={(value) => onChange({ ...condition, resolvedWithinDays: toNumber(value) })}
            />
            <span>days</span>
          </div>
        )}
      </div>
    </>
  );
}

function CreatedControls({ condition, onChange }: { condition: CreatedCondition; onChange: (next: CreatedCondition) => void }) {
  return (
    <>
      <span className="lc-es__operator">within the last</span>
      <div className="lc-es__condition-value lc-es__inline">
        <NumberInput
          aria-label="Created within the last"
          className="lc-es__number"
          min={1}
          allowDecimal={false}
          value={condition.amount || ''}
          onChange={(value) => onChange({ ...condition, amount: toNumber(value) })}
        />
        <Select
          aria-label="Unit"
          className="lc-es__unit"
          allowDeselect={false}
          data={[{ value: 'hours', label: 'hours' }, { value: 'days', label: 'days' }]}
          value={condition.unit}
          onChange={(unit) => onChange({ ...condition, unit: unit === 'days' ? 'days' : 'hours' })}
        />
      </div>
    </>
  );
}

function TextControls({ condition, onChange }: { condition: TextCondition; onChange: (next: TextCondition) => void }) {
  return (
    <>
      <Select
        aria-label="Operator"
        allowDeselect={false}
        data={optionsOf(TEXT_OPERATOR_LABEL)}
        value={condition.operator}
        onChange={(operator) => operator && onChange({ ...condition, operator: operator as TextOperator })}
      />
      <div className="lc-es__condition-value">
        {needsValue(condition.operator) && (
          <VariableField
            ariaLabel="Value"
            placeholder="Text or a variable"
            value={condition.value}
            onChange={(value) => onChange({ ...condition, value })}
          />
        )}
      </div>
    </>
  );
}

export function RuleConditions({ conditions, onChange }: { conditions: RuleCondition[]; onChange: (next: RuleCondition[]) => void }) {
  return (
    <ConditionRows
      conditions={conditions}
      onChange={onChange}
      onAdd={() => onChange([...conditions, blankCondition(nextLocalId('c', conditions))])}
      renderRow={(condition, replace) => {
        const field = condition.kind === 'text' ? condition.field : condition.kind;
        const deleted = condition.kind === 'text' && !isTextField(condition.field);
        return (
          <>
            <Select
              aria-label="Field"
              allowDeselect={false}
              searchable
              error={deleted}
              data={FIELD_OPTIONS}
              value={deleted ? null : field}
              placeholder={deleted ? textFieldLabel(condition.field, RULE_FIELDS) : undefined}
              onChange={(next) => next && replace(withField(condition, next))}
            />
            {condition.kind === 'status' ? (
              <StatusControls condition={condition} onChange={replace} />
            ) : condition.kind === 'created' ? (
              <CreatedControls condition={condition} onChange={replace} />
            ) : (
              <TextControls condition={condition} onChange={replace} />
            )}
          </>
        );
      }}
    />
  );
}
