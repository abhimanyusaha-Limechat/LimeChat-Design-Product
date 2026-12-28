/** The optional AI step of the rule form: the prompt, the values it returns, and conditions on them. */
import { useState } from 'react';
import { Button, NumberInput, Select, TextInput } from 'arceus';
import { Icon } from '../icons';
import {
  AI_OPERATOR_LABEL,
  AI_OUTPUT_LABEL,
  aiOperatorsFor,
  defaultAiValue,
  type AiCondition,
  type AiOperator,
  type AiOutput,
  type AiOutputType,
  type AiStep,
} from './autoMergeRules';
import { ConditionRows } from './ConditionRows';
import { nextLocalId, optionsOf } from './ruleFormUtils';
import { VariableField } from './VariableField';

export const blankAiStep = (): AiStep => {
  const output: AiOutput = { id: 'o1', name: 'score', type: 'score', options: [] };
  return { prompt: '', outputs: [output], conditions: [conditionOn(output, 'a1')] };
};

const conditionOn = (output: AiOutput, id: string): AiCondition => ({
  id,
  outputId: output.id,
  operator: aiOperatorsFor(output.type)[0],
  value: defaultAiValue(output),
});

/** A choice's options as comma-separated text, kept as typed so a trailing comma isn't lost. */
function OptionsInput({ options, onChange }: { options: string[]; onChange: (options: string[]) => void }) {
  const [text, setText] = useState(options.join(', '));
  return (
    <TextInput
      className="lc-es__options"
      aria-label="Options, separated by commas"
      placeholder="Option one, option two"
      value={text}
      onChange={(e) => {
        const next = e.currentTarget.value;
        setText(next);
        onChange([...new Set(next.split(',').map((o) => o.trim()).filter(Boolean))]);
      }}
    />
  );
}

export function RuleAiPrompt({ ai, onChange }: { ai: AiStep; onChange: (next: AiStep) => void }) {
  const replaceOutput = (next: AiOutput) => {
    const before = ai.outputs.find((o) => o.id === next.id);
    onChange({
      ...ai,
      outputs: ai.outputs.map((o) => (o.id === next.id ? next : o)),
      // Another type needs another comparison: "at least 80" means nothing for yes/no.
      conditions:
        before?.type === next.type
          ? ai.conditions
          : ai.conditions.map((c) => (c.outputId === next.id ? conditionOn(next, c.id) : c)),
    });
  };

  return (
    <>
      <VariableField
        ariaLabel="Prompt"
        rows={6}
        placeholder="Describe what to compare and how to score it."
        value={ai.prompt}
        onChange={(prompt) => onChange({ ...ai, prompt })}
      />
      <div className="lc-es__outputs">
        <h4 className="lc-es__label">Values the AI returns</h4>
        <p className="lc-es__hint">
          Use them in the next step and in actions. If the AI doesn't answer in time, the rule doesn't match.
        </p>
        {ai.outputs.map((output, index) => (
          <div key={output.id} className="lc-es__output" role="group" aria-label={`Returned value ${index + 1}`}>
            <TextInput
              aria-label="Name"
              placeholder="e.g. score"
              value={output.name}
              onChange={(e) => replaceOutput({ ...output, name: e.currentTarget.value.toLowerCase().replace(/[\s-]+/g, '_') })}
            />
            <Select
              aria-label="Type"
              allowDeselect={false}
              data={optionsOf(AI_OUTPUT_LABEL)}
              value={output.type}
              onChange={(type) => type && replaceOutput({ ...output, type: type as AiOutputType })}
            />
            {output.type === 'choice' && (
              <OptionsInput options={output.options} onChange={(options) => replaceOutput({ ...output, options })} />
            )}
            <button
              type="button"
              className="lc-es__icon-btn"
              aria-label={`Remove returned value ${output.name || index + 1}`}
              onClick={() => onChange({ ...ai, outputs: ai.outputs.filter((o) => o.id !== output.id) })}
            >
              <Icon name="trash" width={16} height={16} />
            </button>
          </div>
        ))}
        <Button
          variant="subtle"
          color="primary"
          size="xs"
          leftSection={<Icon name="plus" width={14} height={14} />}
          onClick={() =>
            onChange({
              ...ai,
              outputs: [...ai.outputs, { id: nextOutputId(ai), name: '', type: 'yes-no', options: [] }],
            })
          }
        >
          Add value
        </Button>
      </div>
    </>
  );
}

/** Skips ids that conditions still point to, so a new value never revives a condition on a removed one. */
const nextOutputId = ({ outputs, conditions }: AiStep) =>
  nextLocalId('o', [...outputs, ...conditions.map((c) => ({ id: c.outputId }))]);

function AiValueInput({ output, value, onChange }: { output: AiOutput; value: string; onChange: (value: string) => void }) {
  if (output.type === 'score')
    return (
      <NumberInput
        aria-label="Value"
        className="lc-es__number"
        min={0}
        max={100}
        allowDecimal={false}
        value={value}
        onChange={(next) => onChange(String(next))}
      />
    );
  if (output.type === 'text')
    return <TextInput aria-label="Value" value={value} onChange={(e) => onChange(e.currentTarget.value)} />;
  return (
    <Select
      aria-label="Value"
      allowDeselect={false}
      data={output.type === 'yes-no' ? [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] : output.options}
      value={value || null}
      onChange={(next) => onChange(next ?? '')}
    />
  );
}

export function RuleAiConditions({ ai, onChange }: { ai: AiStep; onChange: (next: AiStep) => void }) {
  const [firstOutput] = ai.outputs;
  if (!firstOutput) return <p className="lc-es__hint">Add a returned value in the AI step first.</p>;
  const setConditions = (conditions: AiCondition[]) => onChange({ ...ai, conditions });

  return (
    <ConditionRows
      conditions={ai.conditions}
      onChange={setConditions}
      onAdd={() => setConditions([...ai.conditions, conditionOn(firstOutput, nextLocalId('a', ai.conditions))])}
      renderRow={(condition, replace) => {
        const output = ai.outputs.find((o) => o.id === condition.outputId);
        return (
          <>
            <Select
              aria-label="AI value"
              allowDeselect={false}
              error={!output}
              placeholder="Removed value"
              data={ai.outputs.map((o) => ({ value: o.id, label: o.name || 'Unnamed value' }))}
              value={output?.id ?? null}
              onChange={(id) => {
                const next = ai.outputs.find((o) => o.id === id);
                if (next) replace(conditionOn(next, condition.id));
              }}
            />
            <Select
              aria-label="Operator"
              allowDeselect={false}
              disabled={!output}
              data={(output ? aiOperatorsFor(output.type) : [condition.operator]).map((o) => ({ value: o, label: AI_OPERATOR_LABEL[o] }))}
              value={condition.operator}
              onChange={(operator) => operator && replace({ ...condition, operator: operator as AiOperator })}
            />
            <div className="lc-es__condition-value">
              {output && <AiValueInput output={output} value={condition.value} onChange={(value) => replace({ ...condition, value })} />}
            </div>
          </>
        );
      }}
    />
  );
}
