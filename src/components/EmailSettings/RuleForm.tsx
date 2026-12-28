/**
 * RuleForm — one auto-merge rule as numbered steps, read top to bottom. The AI step and the
 * conditions on its answer only exist once "Add AI step" is used.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Button, MultiSelect, TextInput } from 'arceus';
import { EMAIL_INBOXES } from '../../data/emailDemo';
import { Icon } from '../icons';
import { mergesWithoutComparing, type AutoMergeRule, type RuleErrors } from './autoMergeRules';
import { Notice } from './parts';
import { RuleActionsStep } from './RuleActionsStep';
import { RuleAiConditions, RuleAiPrompt, blankAiStep } from './RuleAiStep';
import { RuleConditions } from './RuleConditions';

const INBOX_OPTIONS = EMAIL_INBOXES.map((inbox) => ({ value: inbox.id, label: inbox.name }));

function Errors({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <ul className="lc-es__errors">
      {messages.map((message) => (
        <li key={message} className="lc-es__error">{message}</li>
      ))}
    </ul>
  );
}

function Step({
  number,
  title,
  hint,
  errors,
  aside,
  children,
}: {
  number: number;
  title: string;
  hint: string;
  errors?: string[];
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="lc-es__step" aria-label={title} data-anchor="auto-merge-rule-step" data-anchor-key={title}>
      <span className="lc-es__number-badge lc-es__step-number" aria-hidden="true">{number}</span>
      <div className="lc-es__step-card" data-invalid={errors?.length ? true : undefined} tabIndex={-1}>
        <div className="lc-es__step-heading">
          <div>
            <h3 className="lc-es__title">{title}</h3>
            <p className="lc-es__hint">{hint}</p>
          </div>
          {aside}
        </div>
        <Errors messages={errors} />
        {children}
      </div>
    </section>
  );
}

export interface RuleFormProps {
  rule: AutoMergeRule;
  onChange: (rule: AutoMergeRule) => void;
  /** By step; empty until the first try at saving. */
  errors: RuleErrors;
}

export function RuleForm({ rule, onChange, errors }: RuleFormProps) {
  const formRef = useRef<HTMLDivElement>(null);
  const invalid = Object.keys(errors).length > 0;
  // A failed save takes you to the first problem, which may be off screen.
  useEffect(() => {
    if (invalid) formRef.current?.querySelector<HTMLElement>('[data-invalid] input, .lc-es__step-card[data-invalid]')?.focus();
  }, [invalid]);

  const { ai } = rule;
  const set = (patch: Partial<AutoMergeRule>) => onChange({ ...rule, ...patch });

  return (
    <div ref={formRef} className="lc-es lc-es--form">
      <div className="lc-es__name" data-invalid={errors.name ? true : undefined}>
        <TextInput
          label="Rule name"
          placeholder="e.g. Same issue"
          value={rule.name}
          error={errors.name?.[0]}
          onChange={(e) => set({ name: e.currentTarget.value })}
        />
      </div>

      {rule.offReason && <Notice>{rule.offReason} Fix the condition and save to use this rule again.</Notice>}

      <div className="lc-es__steps">
        <Step number={1} title="Inboxes" hint="The email inboxes this rule covers." errors={errors.inboxes}>
          <div className="lc-es__radios" role="radiogroup" aria-label="Inboxes">
            {[
              { all: true, label: 'All email inboxes' },
              { all: false, label: 'Only some' },
            ].map((option) => (
              <label key={option.label}>
                <input
                  type="radio"
                  name="rule-inboxes"
                  checked={(rule.inboxes === 'all') === option.all}
                  onChange={() => set({ inboxes: option.all ? 'all' : [] })}
                />
                {option.label}
              </label>
            ))}
          </div>
          {rule.inboxes !== 'all' && (
            <MultiSelect
              aria-label="Email inboxes"
              placeholder="Pick inboxes"
              data={INBOX_OPTIONS}
              value={rule.inboxes}
              onChange={(inboxes) => set({ inboxes })}
            />
          )}
        </Step>

        <Step
          number={2}
          title="Conditions"
          hint="Checked against each of the customer's other tickets. All must be true."
          errors={errors.conditions}
        >
          <RuleConditions conditions={rule.conditions} onChange={(conditions) => set({ conditions })} />
        </Step>

        {ai ? (
          <>
            <Step
              number={3}
              title="AI step"
              hint="For anything that isn't an exact match, such as how similar two issues are."
              errors={errors.ai}
              aside={
                <Button variant="subtle" color="gray" size="xs" onClick={() => set({ ai: null })}>
                  Remove AI step
                </Button>
              }
            >
              <RuleAiPrompt ai={ai} onChange={(next) => set({ ai: next })} />
            </Step>
            <Step number={4} title="AI conditions" hint="Checked on what the AI returned. All must be true." errors={errors['ai-conditions']}>
              <RuleAiConditions ai={ai} onChange={(next) => set({ ai: next })} />
            </Step>
          </>
        ) : (
          <div className="lc-es__add-step">
            <Button
              variant="outline"
              color="primary"
              size="sm"
              leftSection={<Icon name="sparkle" width={16} height={16} />}
              onClick={() => set({ ai: blankAiStep() })}
            >
              Add AI step
            </Button>
            <span className="lc-es__hint">Optional. Scores or compares the two issues.</span>
          </div>
        )}

        <Step number={ai ? 5 : 3} title="Actions" hint="What happens when everything above is true." errors={errors.actions}>
          {mergesWithoutComparing(rule) && (
            <Notice>
              This rule never compares what the emails say, so every new email from a customer would be merged into their
              latest matching ticket. Add a text condition or an AI step.
            </Notice>
          )}
          <RuleActionsStep
            actions={rule.actions}
            aiNames={ai?.outputs.map((o) => o.name).filter(Boolean) ?? []}
            onChange={(actions) => set({ actions })}
          />
        </Step>
      </div>
    </div>
  );
}
