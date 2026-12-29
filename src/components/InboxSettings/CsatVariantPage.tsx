/**
 * Settings → Inboxes → an inbox → a CSAT variant: a page of its own, like a scheduled report.
 * Nothing changes until Save; leaving with unsaved text asks first.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../Button';
import { Modal } from '../Modal';
import { NativeSelect } from '../Select';
import { SettingsPage, type SettingsTab } from '../SettingsPage';
import { LabelRows, MessageRow } from './CsatContentRows';
import {
  QUESTION_MAX,
  builtInContent,
  contentErrors,
  emptyLabels,
  fillEmpty,
  questionLength,
  trimContent,
  variantErrors,
  type CsatField,
  type CsatVariant,
} from './csatVariants';
import { defaultContent, type InboxCsat } from './InboxCsatTab';
import { SectionHeading } from './InboxSettingsSections';
import './InboxSettings.css';

export interface CsatVariantPageProps {
  inboxName: string;
  channel: string;
  csat: InboxCsat;
  fields: CsatField[];
  /** The variant being edited; undefined for a new one. */
  variant?: CsatVariant;
  /** Names the unsaved text kept while this page is closed, e.g. the inbox and variant ids. */
  draftKey: string;
  onSave: (variant: CsatVariant) => void;
  onBack: () => void;
  tabs: SettingsTab[];
  onTabChange: (id: string) => void;
}

/**
 * Unsaved forms by `draftKey`. Browser Back and the sidebar leave the page without asking, so what
 * was typed waits here for the page to be opened again. Save and Discard drop it.
 */
const unsaved = new Map<string, CsatVariant>();

/** What the form starts from: the saved variant, minus anything that no longer exists. */
function startingDraft(variant: CsatVariant | undefined, csat: InboxCsat, fields: CsatField[]): CsatVariant {
  const scale = csat.ratingScale;
  const exists = (id: string | undefined) => fields.some((f) => f.id === id);
  // The field the other variants that are on use, which this one has to share.
  const shared = csat.variants.find((v) => v.on && v.id !== variant?.id && exists(v.fieldId))?.fieldId;
  if (!variant) {
    return {
      id: `variant-${Date.now()}`,
      name: '',
      on: true,
      fieldId: shared ?? (fields.length === 1 ? fields[0].id : ''),
      optionId: '',
      scale,
      message: '',
      reminderMessage: '',
      feedbackPrompt: '',
      thankYou: '',
      labels: emptyLabels(scale),
    };
  }
  const fieldId = variant.on && shared ? shared : exists(variant.fieldId) ? variant.fieldId : '';
  const field = fields.find((f) => f.id === fieldId);
  return {
    ...variant,
    fieldId,
    optionId: field?.options.some((o) => o.id === variant.optionId) ? variant.optionId : '',
    scale,
    labels: variant.scale === scale ? variant.labels : emptyLabels(scale),
  };
}

export function CsatVariantPage({ inboxName, channel, csat, fields, variant, draftKey, onSave, onBack, tabs, onTabChange }: CsatVariantPageProps) {
  const [initial] = useState(() => startingDraft(variant, csat, fields));
  const [restored] = useState(() => unsaved.get(draftKey));
  // On/off is switched from the list, so a restored form takes the variant's current value.
  const [draft, setDraft] = useState(() =>
    restored ? startingDraft({ ...restored, on: variant?.on ?? restored.on }, csat, fields) : initial,
  );
  const patch = (next: Partial<CsatVariant>) => setDraft((prev) => ({ ...prev, ...next }));
  const [tried, setTried] = useState(false);
  /** Where the user asked to go while there were unsaved changes. */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const nameId = useId();
  const nameErrorId = useId();

  const others = csat.variants.filter((v) => v.id !== draft.id);
  const errors = variantErrors(draft, others, channel, fields);
  // What's wrong with text already typed shows as it happens; what's missing waits for Save.
  const live = contentErrors(draft, draft.scale, channel, { optional: true });
  if (draft.name.trim() && errors.name) live.name = errors.name;
  const shown: Record<string, string> = tried ? errors : live;
  const count = Object.keys(errors).length;
  const fallback = fillEmpty(defaultContent(csat), builtInContent(draft.scale));
  const lockedField = draft.on ? others.find((v) => v.on && fields.some((f) => f.id === v.fieldId))?.fieldId : undefined;
  const field = fields.find((f) => f.id === draft.fieldId);
  const taken = new Set(draft.on ? others.filter((v) => v.on && v.fieldId === draft.fieldId).map((v) => v.optionId) : []);
  const noOption = !field
    ? ''
    : !field.options.length
      ? `${field.name} has no options yet. Add one under Custom fields.`
      : field.options.every((o) => taken.has(o.id))
        ? `Every ${field.name} option is in use. Turn a variant off, or add an option under Custom fields.`
        : '';
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const stale = variant && variant.scale !== csat.ratingScale;

  useEffect(() => {
    if (!dirty) {
      unsaved.delete(draftKey);
      return;
    }
    unsaved.set(draftKey, draft);
    // Reload and closing the tab can't be restored from, so the browser asks.
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft, dirty, draftKey]);

  const leave = (go: () => void) => (dirty ? setLeaving(() => go) : go());
  const save = () => {
    if (!count) {
      unsaved.delete(draftKey);
      return onSave(trimContent({ ...draft, name: draft.name.trim() }));
    }
    setTried(true);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };

  return (
    <SettingsPage
      tabs={tabs}
      activeTab="inboxes"
      onTabChange={(id) => leave(() => onTabChange(id))}
      title={variant ? `Edit ${variant.name}` : 'Add CSAT variant'}
      description={inboxName}
      onBack={() => leave(onBack)}
      // Also live when something is missing, so pressing it says what.
      headerActions={<Button disabled={!!variant && !dirty && !count} onClick={save}>Save</Button>}
    >
      <div ref={formRef} className="lc-inbs">
        {restored && dirty && (
          <p className="lc-inbs__list-hint lc-inbs__row-desc" role="status">
            Your unsaved changes are back. Save them, or go Back and discard them.
          </p>
        )}
        {tried && count > 0 && (
          <p className="lc-inbs__error" role="alert">
            {count === 1 ? '1 field needs' : `${count} fields need`} attention before this can be saved.
          </p>
        )}

        <section className="lc-inbs__group" aria-label="Variant">
          <SectionHeading title="Variant" description="Who gets this survey instead of the Default CSAT." />
          <div className="lc-inbs__table">
            <div className="lc-inbs__row">
              <label className="lc-inbs__label" htmlFor={nameId}>Name</label>
              <div className="lc-inbs__field">
                <input
                  id={nameId}
                  className="lc-inbs__input"
                  autoComplete="off"
                  dir="auto"
                  value={draft.name}
                  aria-invalid={shown.name ? true : undefined}
                  aria-describedby={shown.name ? nameErrorId : undefined}
                  onChange={(e) => patch({ name: e.currentTarget.value })}
                />
                {shown.name && <p id={nameErrorId} className="lc-inbs__error">{shown.name}</p>}
              </div>
            </div>
            <div className="lc-inbs__row">
              <div className="lc-inbs__row-label">
                <span className="lc-inbs__label">Condition</span>
                <p className="lc-inbs__row-desc">
                  Checked when the chat is resolved. If the field is empty, the Default CSAT is sent.
                  {lockedField && ' Variants that are on all use the same field.'}
                </p>
              </div>
              <div className="lc-inbs__field">
                <NativeSelect
                  aria-label="Custom field"
                  fullWidth
                  placeholder="Choose a custom field"
                  data={fields.map((f) => ({ value: f.id, label: f.name }))}
                  value={draft.fieldId}
                  error={shown.field}
                  disabled={!!lockedField && draft.fieldId === lockedField && !shown.field}
                  onChange={(e) => patch({ fieldId: e.currentTarget.value, optionId: '' })}
                />
                <NativeSelect
                  aria-label="Option"
                  fullWidth
                  placeholder="Choose an option"
                  data={(field?.options ?? []).map((o) => ({
                    value: o.id,
                    label: taken.has(o.id) ? `${o.label} (in use)` : o.label,
                    disabled: taken.has(o.id),
                  }))}
                  value={draft.optionId}
                  error={shown.option}
                  disabled={!field}
                  onChange={(e) => patch({ optionId: e.currentTarget.value })}
                />
                {noOption && <p className="lc-inbs__error">{noOption}</p>}
              </div>
            </div>
          </div>
        </section>

        <section className="lc-inbs__group" aria-label="Messages">
          <SectionHeading
            title="Messages"
            description="Each field shows the Default CSAT text beneath it, to translate from."
            action={
              <Button variant="default" size="sm" textTransform="none" onClick={() => setDraft((prev) => fillEmpty(prev, fallback))}>
                Copy default text to empty fields
              </Button>
            }
          />
          <div className="lc-inbs__table">
            <MessageRow
              label="Question"
              description="Asks for the rating. Each variable counts as 100 characters. With no name to show, customers see “our team” or “there”."
              value={draft.message}
              error={shown.message}
              fallback={fallback.message}
              count={questionLength(draft.message)}
              max={QUESTION_MAX}
              onChange={(message) => patch({ message })}
            />
            <MessageRow
              label="Reminder"
              description="Sent if the customer hasn't rated yet."
              value={draft.reminderMessage}
              error={shown.reminderMessage}
              fallback={fallback.reminderMessage}
              onChange={(reminderMessage) => patch({ reminderMessage })}
            />
            <MessageRow
              label="Feedback prompt"
              description="Asks for more detail after a rating."
              value={draft.feedbackPrompt}
              error={shown.feedbackPrompt}
              fallback={fallback.feedbackPrompt}
              onChange={(feedbackPrompt) => patch({ feedbackPrompt })}
            />
            <MessageRow
              label="Thank-you message"
              description="Closes the survey."
              value={draft.thankYou}
              error={shown.thankYou}
              fallback={fallback.thankYou}
              onChange={(thankYou) => patch({ thankYou })}
            />
          </div>
        </section>

        <section className="lc-inbs__group" aria-label="Rating labels">
          <SectionHeading
            title="Rating labels"
            description={
              stale
                ? 'The rating scale has changed since this variant was saved, so write its labels again.'
                : 'What customers see for each rating.'
            }
          />
          <div className="lc-inbs__table">
            <LabelRows
              scale={draft.scale}
              channel={channel}
              value={draft.labels}
              errors={shown}
              fallback={fallback.labels}
              onChange={(labels) => patch({ labels })}
            />
          </div>
        </section>
      </div>

      <Modal
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title="Discard your changes?"
        description="This variant has changes that haven't been saved."
        footer={
          <>
            <Button variant="default" textTransform="none" onClick={() => setLeaving(null)}>Keep editing</Button>
            <Button
              color="red"
              onClick={() => {
                // Set clean first, or the effect would put the text straight back.
                setDraft(initial);
                unsaved.delete(draftKey);
                leaving?.();
              }}
            >
              Discard
            </Button>
          </>
        }
      />
    </SettingsPage>
  );
}
