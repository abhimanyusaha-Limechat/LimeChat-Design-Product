/**
 * Settings → Inboxes → an inbox → a CSAT variant: a page of its own, like a scheduled report.
 * Nothing changes until Save; leaving with unsaved text asks first.
 */
import { useId, useRef, useState } from 'react';
import { Button } from '../Button';
import { NativeSelect } from '../Select';
import { SettingsPage, type SettingsTab } from '../SettingsPage';
import { CsatContentSections } from './CsatContentRows';
import {
  builtInContent,
  contentErrors,
  emptyLabels,
  fillEmpty,
  trimContent,
  variantErrors,
  type CsatField,
  type CsatVariant,
} from './csatVariants';
import { defaultContent, type InboxCsat } from './InboxCsatTab';
import { SectionHeading } from './InboxSettingsSections';
import { useUnsavedDraft } from './useUnsavedDraft';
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
  /** The settings section the page sits in. */
  activeTab?: string;
  /** Where the text under each field comes from. */
  fallbackName?: string;
}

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

export function CsatVariantPage({ inboxName, channel, csat, fields, variant, draftKey, onSave, onBack, tabs, onTabChange, activeTab = 'inboxes', fallbackName = 'Default CSAT' }: CsatVariantPageProps) {
  const { draft, setDraft, dirty, restored, forget, leave, discardDialog } = useUnsavedDraft(
    draftKey,
    () => startingDraft(variant, csat, fields),
    // On/off is switched from the list, so a restored form takes the variant's current value.
    (kept) => startingDraft({ ...kept, on: variant?.on ?? kept.on }, csat, fields),
  );
  const patch = (next: Partial<CsatVariant>) => setDraft((prev) => ({ ...prev, ...next }));
  const [tried, setTried] = useState(false);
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
  const stale = variant && variant.scale !== csat.ratingScale;

  const save = () => {
    if (!count) {
      forget();
      return onSave(trimContent({ ...draft, name: draft.name.trim() }));
    }
    setTried(true);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };

  return (
    <SettingsPage
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={(id) => leave(() => onTabChange(id))}
      title={variant ? `Edit ${variant.name}` : 'Add CSAT variant'}
      description={inboxName}
      onBack={() => leave(onBack)}
      // Also live when something is missing, so pressing it says what.
      headerActions={<Button disabled={!!variant && !dirty && !count} onClick={save}>Save</Button>}
    >
      <div ref={formRef} className="lc-inbs">
        {restored && (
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
          <SectionHeading title="Variant" description="Who gets this survey instead of the usual one." />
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
                  Checked when the chat is resolved. If the field is empty, the usual survey is sent.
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

        <CsatContentSections
          content={draft}
          scale={draft.scale}
          channel={channel}
          errors={shown}
          fallback={fallback}
          messagesDescription={`Each field shows the ${fallbackName} text beneath it, to translate from.`}
          labelsDescription={stale ? 'The rating scale has changed since this variant was saved, so write its labels again.' : undefined}
          onChange={patch}
        />
      </div>

      {discardDialog("This variant has changes that haven't been saved.")}
    </SettingsPage>
  );
}
