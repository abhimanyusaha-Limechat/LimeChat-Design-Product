/**
 * Settings → CSAT configurations → one configuration: a page of its own. Nothing changes until
 * Save; leaving with unsaved changes asks first.
 */
import { useId, useRef, useState } from 'react';
import { BotCsatSettings } from '../BotCsatSettings';
import { Button } from '../Button';
import { Icon } from '../icons';
import {
  CsatContentSections,
  CsatVariantPage,
  CsatVariantsSection,
  DurationSection,
  FieldNotes,
  REMINDER_DELAY,
  RadioRow,
  Row,
  SCALES,
  SectionHeading,
  SendingRows,
  upsert,
  useUnsavedDraft,
} from '../InboxSettings';
import { builtInContent, trimContent, type CsatField } from '../InboxSettings/csatVariants';
import type { InboxCsat } from '../InboxSettings/InboxCsatTab';
import { Modal } from '../Modal';
import { SettingsPage, type SettingsTab } from '../SettingsPage';
import { TagsInput } from '../TagsInput';
import {
  ANY_CHANNEL,
  DEFAULT_REMINDER,
  DEFAULT_SENDING,
  DESCRIPTION_LIMIT,
  NAME_MAX,
  PLURAL,
  TYPE_ICON,
  TYPE_LABEL,
  configErrors,
  emptySurvey,
  movedTargets,
  newConfigId,
  surveyContent,
  withContent,
  type BotSurvey,
  type CsatConfig,
  type CsatConfigType,
} from './csatConfigs';
import type { CsatTargets } from './targets';
import '../InboxSettings/InboxSettings.css';

/** The move dialog names each move up to this many, and sums them up beyond it. */
const MOVES_LISTED = 3;
/** Who the "Assigned to" row picks, and what is worth knowing about each type. */
const ASSIGN: Record<CsatConfigType, { placeholder: string; description: string }> = {
  inbox: { placeholder: 'Search inboxes', description: 'Their agent conversations use this survey.' },
  agent: {
    placeholder: 'Search agents',
    description: "Used in every inbox they work in, in place of that inbox's text and language. A matching variant still wins.",
  },
  bot: { placeholder: 'Search bots', description: 'Used in place of the Bot CSAT settings.' },
};

export interface CsatConfigPageProps {
  /** The configuration being edited; undefined for a new one. */
  config?: CsatConfig;
  /** What a new one is for, chosen before the page opened. */
  newType: CsatConfigType;
  configs: CsatConfig[];
  targets: CsatTargets;
  /** The account's single-select conversation custom fields, which variants are picked by. */
  fields: CsatField[];
  /** A new Bot configuration starts as a copy of the Bot CSAT settings. */
  botDefaults: BotSurvey;
  /** The Bot CSAT master switch: off, no bot survey is sent. */
  botEnabled: boolean;
  onSave: (config: CsatConfig) => void;
  onBack: () => void;
  tabs: SettingsTab[];
  onTabChange: (id: string) => void;
}

export function CsatConfigPage({ config, newType, configs, targets, fields, botDefaults, botEnabled, onSave, onBack, tabs, onTabChange }: CsatConfigPageProps) {
  const { draft, setDraft, dirty, restored, forget, leave, discardDialog } = useUnsavedDraft<CsatConfig>(
    `csat-config/${config?.id ?? newConfigId(newType)}`,
    () => config ?? { id: `csat-${Date.now()}`, name: '', description: '', type: newType, targets: [], survey: emptySurvey(), sending: DEFAULT_SENDING, reminder: DEFAULT_REMINDER, variants: [], bot: botDefaults },
  );
  const patch = (next: Partial<CsatConfig>) => setDraft((prev) => ({ ...prev, ...next }));
  const patchBot = (next: Partial<BotSurvey>) => setDraft((prev) => ({ ...prev, bot: { ...prev.bot, ...next } }));
  const [tried, setTried] = useState(false);
  const [confirmingMoves, setConfirmingMoves] = useState(false);
  /** The variant whose page is showing, by id or 'new'; '' for the configuration's own page. */
  const [openVariant, setOpenVariant] = useState('');
  const [lastVariant, setLastVariant] = useState('');
  const formRef = useRef<HTMLDivElement>(null);
  const nameNotesId = useId();
  const descriptionNotesId = useId();

  const others = configs.filter((c) => c.id !== draft.id);
  const errors = configErrors(draft, others);
  // What is wrong with typed text shows as it is typed; what's missing waits for Save.
  const shown: Record<string, string> = { ...(tried && errors) };
  if (draft.name.trim() && errors.name) shown.name = errors.name;
  if (errors.description) shown.description = errors.description;
  const count = Object.keys(errors).length;
  const options = targets[draft.type];
  const picked = options.filter((t) => draft.targets.includes(t.id)).map((t) => t.label);
  const moved = movedTargets(configs, draft);
  const labelOf = (id: string) => options.find((t) => t.id === id)?.label ?? id;
  const sources = new Set(moved.map((m) => m.from)).size;
  const movedSummary =
    moved.length > MOVES_LISTED
      ? `${moved.length} ${PLURAL[draft.type]} will move here from ${sources === 1 ? moved[0].from : `${sources} other configurations`}, including ${moved
          .slice(0, MOVES_LISTED)
          .map((m) => labelOf(m.id))
          .join(', ')}.`
      : moved.map((m) => `${labelOf(m.id)} leaves ${m.from}.`).join(' ');
  const { survey, bot } = draft;
  const variantsOn = draft.type === 'inbox' && draft.variants.some((v) => v.on);
  const emailInboxes = draft.type === 'inbox' ? options.filter((t) => t.type === 'email' && draft.targets.includes(t.id)) : [];
  const scaleRow = (
    <RadioRow
      label="CSAT rating scale"
      description={variantsOn ? 'Turn all variants off to change the scale.' : 'The scale customers use to rate their experience.'}
      choices={SCALES}
      value={survey.scale}
      off={false}
      locked={variantsOn}
      onChange={(scale) => patch({ survey: { ...survey, scale } })}
    />
  );

  const commit = () => {
    forget();
    onSave({
      ...draft,
      name: draft.name.trim(),
      description: draft.description.trim(),
      survey: draft.type === 'bot' ? survey : withContent(survey, trimContent(surveyContent(survey))),
    });
  };
  // The configuration's survey in the shape an inbox's variants are written against.
  const variantCsat: InboxCsat = {
    enabled: true,
    ...draft.sending,
    ratingScale: survey.scale,
    message: survey.message,
    reminder: { ...draft.reminder, message: survey.reminderMessage },
    feedbackPrompt: survey.feedbackPrompt,
    thankYou: survey.thankYou,
    labels: survey.labels,
    variants: draft.variants,
  };
  const save = () => {
    if (count) {
      setTried(true);
      // Its parent, because a Bot configuration's fields sit beside the form, not inside it.
      requestAnimationFrame(() => formRef.current?.parentElement?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    } else if (moved.length) setConfirmingMoves(true);
    else commit();
  };

  // A view of this page, not a route: the unsaved configuration stays where it is.
  if (openVariant) {
    const back = (id: string) => {
      setOpenVariant('');
      setLastVariant(id);
    };
    return (
      <CsatVariantPage
        inboxName={draft.name.trim() || 'New inbox configuration'}
        channel={ANY_CHANNEL}
        csat={variantCsat}
        fields={fields}
        variant={draft.variants.find((v) => v.id === openVariant)}
        draftKey={`csat-config/${draft.id}/${openVariant}`}
        activeTab="csat"
        fallbackName="configuration's"
        tabs={tabs}
        onTabChange={onTabChange}
        onBack={() => back(openVariant === 'new' ? '' : openVariant)}
        onSave={(saved) => {
          patch({ variants: upsert(draft.variants, saved) });
          back(saved.id);
        }}
      />
    );
  }

  return (
    <SettingsPage
      tabs={tabs}
      activeTab="csat"
      onTabChange={(id) => leave(() => onTabChange(id))}
      title={config ? `Edit ${config.name}` : `New ${TYPE_LABEL[newType].toLowerCase()} CSAT configuration`}
      onBack={() => leave(onBack)}
      // Also live when something is missing, so pressing it says what.
      headerActions={
        <Button disabled={!!config && !dirty && !count} onClick={save}>
          Save
        </Button>
      }
    >
      <div ref={formRef} className="lc-inbs" data-anchor="csat-config-page">
        {restored && (
          <p className="lc-inbs__row-desc" role="status">
            Your unsaved changes are back. Save them, or go Back and discard them.
          </p>
        )}
        {tried && count > 0 && (
          <p className="lc-inbs__error" role="alert">
            {count === 1 ? '1 field needs' : `${count} fields need`} attention before this can be saved.
          </p>
        )}

        <section className="lc-inbs__group" aria-label="Configuration">
          <SectionHeading title="Configuration" description="What it is called, and who gets this survey." />
          <div className="lc-inbs__table lc-inbs__table--open">
            <Row label="Name" description="Shown in the list and wherever it is assigned.">
              <div className="lc-inbs__field">
                <input
                  className="lc-inbs__input"
                  aria-label="Name"
                  autoComplete="off"
                  dir="auto"
                  value={draft.name}
                  aria-invalid={shown.name ? true : undefined}
                  aria-describedby={nameNotesId}
                  onChange={(e) => patch({ name: e.currentTarget.value })}
                />
                {/* No `maxLength`, as for the rating labels: it would cut a pasted name without saying so. */}
                <FieldNotes id={nameNotesId} error={shown.name} count={draft.name.trim().length} max={NAME_MAX} />
              </div>
            </Row>
            <Row label="Description" description="Optional. What this survey is for. Only your team sees it.">
              <div className="lc-inbs__field">
                <textarea
                  className="lc-inbs__input lc-inbs__textarea"
                  aria-label="Description"
                  rows={2}
                  dir="auto"
                  value={draft.description}
                  aria-invalid={shown.description ? true : undefined}
                  aria-describedby={descriptionNotesId}
                  onChange={(e) => patch({ description: e.currentTarget.value })}
                />
                <FieldNotes id={descriptionNotesId} error={shown.description} count={draft.description.trim().length} max={DESCRIPTION_LIMIT} />
              </div>
            </Row>
            <Row label="Type" description="Chosen when the configuration was added. It can't be changed.">
              <span className="lc-inbs__fixed">
                <Icon name={TYPE_ICON[draft.type]} aria-hidden="true" />
                {TYPE_LABEL[draft.type]}
              </span>
            </Row>
            <Row label="Assigned to" description={ASSIGN[draft.type].description}>
              <TagsInput
                className="lc-inbs__targets"
                ariaLabel="Assigned to"
                placeholder={ASSIGN[draft.type].placeholder}
                data={options.map((t) => t.label)}
                value={picked}
                onChange={(labels) => patch({ targets: options.filter((t) => labels.includes(t.label)).map((t) => t.id) })}
              />
            </Row>
          </div>
          {emailInboxes.length > 0 && (
            <p className="lc-inbs__notice" role="status">
              {emailInboxes.length > MOVES_LISTED ? `${emailInboxes.length} assigned inboxes` : emailInboxes.map((t) => t.label).join(', ')}{' '}
              {emailInboxes.length > 1 ? 'are email inboxes' : 'is an email inbox'}. Email gets no rating buttons or variants.
            </p>
          )}
        </section>

        {draft.type === 'inbox' && (
          <section className="lc-inbs__group" aria-label="Sending">
            <SectionHeading title="Sending" description="Used in place of each assigned inbox's own settings. Agent CSAT stays on or off per inbox." />
            <div className="lc-inbs__table">
              <SendingRows value={draft.sending} onChange={(next) => patch({ sending: { ...draft.sending, ...next } })}>
                {scaleRow}
              </SendingRows>
            </div>
          </section>
        )}

        {draft.type !== 'bot' && (
          <CsatContentSections
            content={surveyContent(survey)}
            scale={survey.scale}
            channel={ANY_CHANNEL}
            errors={shown}
            fallback={builtInContent(survey.scale)}
            messagesDescription="Each field shows the default text beneath it. Whether the survey is sent stays on each inbox."
            before={draft.type === 'agent' ? scaleRow : undefined}
            buttons={draft.type !== 'inbox' || draft.sending.format === 'embedded'}
            onChange={(next) => setDraft((prev) => ({ ...prev, survey: withContent(prev.survey, next) }))}
          />
        )}

        {draft.type === 'inbox' && (
          <DurationSection
            title="Enable CSAT reminder"
            description="Nudge customers who haven't answered the survey yet. This replaces the inbox's reminder timing."
            toggle={{ checked: draft.reminder.enabled, onChange: (enabled) => patch({ reminder: { ...draft.reminder, enabled } }) }}
            rows={REMINDER_DELAY}
            values={{ delay: draft.reminder.delay }}
            onChange={({ delay }) => patch({ reminder: { ...draft.reminder, delay } })}
            errors={{ delay: shown.delay }}
          />
        )}

        {draft.type === 'inbox' && (
          <CsatVariantsSection
            savedWithPage
            csat={variantCsat}
            fields={fields}
            state="data"
            onChange={(variants) => patch({ variants })}
            onOpen={setOpenVariant}
            onRetry={() => {}}
            onGoToCustomFields={() => leave(() => onTabChange('custom-fields'))}
            returnedFrom={lastVariant ? { id: lastVariant, saved: false } : undefined}
          />
        )}
      </div>

      {draft.type === 'bot' && (
        <BotCsatSettings
          notice={
            !botEnabled && (
              <p className="lc-inbs__row-desc" role="note">
                Bot CSAT is off, so no bot surveys are sent. Turn it on under Bot CSAT.
              </p>
            )
          }
          flows={bot.flows}
          flowsError={shown.flows}
          onFlowChange={(key, on) => patchBot({ flows: { ...bot.flows, [key]: on } })}
          ratingScale={bot.ratingScale}
          onRatingScaleChange={(ratingScale) => patchBot({ ratingScale })}
          csatDelay={bot.csatDelay}
          onCsatDelayChange={(field, value) => patchBot({ csatDelay: { ...bot.csatDelay, [field]: value } })}
          reminderDelay={bot.reminderDelay}
          onReminderDelayChange={(field, value) => patchBot({ reminderDelay: { ...bot.reminderDelay, [field]: value } })}
        />
      )}

      <Modal
        open={confirmingMoves}
        onClose={() => setConfirmingMoves(false)}
        title="Move to this configuration?"
        description={movedSummary}
        footer={
          <>
            <Button variant="default" onClick={() => setConfirmingMoves(false)}>
              Cancel
            </Button>
            <Button onClick={commit}>Move and save</Button>
          </>
        }
      />
      {discardDialog("This configuration has changes that haven't been saved.")}
    </SettingsPage>
  );
}
