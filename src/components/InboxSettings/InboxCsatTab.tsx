/**
 * The CSAT tab of InboxSettings: how and when this inbox asks customers to rate an
 * agent's conversation (one master switch dims those rows), the Default CSAT's text,
 * the reminder, and the variants that replace the default for matching chats.
 */
import { useState, type ReactNode } from 'react';
import type { InboxType } from '../InboxesTable';
import { LabelRows, MessageRow } from './CsatContentRows';
import { CsatVariantsSection, type CsatVariantsProps } from './CsatVariantsSection';
import {
  QUESTION_MAX,
  builtInContent,
  contentErrors,
  questionLength,
  type CsatContent,
  type CsatLabels,
  type CsatVariant,
  type RatingScale,
} from './csatVariants';
import {
  DurationSection,
  RadioRow,
  SectionHeading,
  SwitchRow,
  type Choice,
  type DurationRow,
  type InboxDuration,
} from './InboxSettingsSections';

export interface InboxCsat {
  enabled: boolean;
  format: 'link' | 'embedded';
  sendingType: 'automatic' | 'agent';
  ratingScale: RatingScale;
  /** Also send the survey when a conversation was auto resolved. */
  sendWhenAutoResolved: boolean;
  /** Also send the survey during out-of-office hours. */
  sendOutOfOffice: boolean;
  message: string;
  /** Nudges a customer who hasn't answered the survey. */
  reminder: { enabled: boolean; delay: InboxDuration; message: string };
  /** Embedded CSAT only: asked after a rating, then the closing message. */
  feedbackPrompt: string;
  thankYou: string;
  /** Kept per scale, so switching the scale and back loses nothing. */
  labels: Record<RatingScale, CsatLabels>;
  variants: CsatVariant[];
}

/** The Default CSAT's text, in the shape a variant replaces. */
export const defaultContent = (csat: InboxCsat): CsatContent => ({
  message: csat.message,
  reminderMessage: csat.reminder.message,
  feedbackPrompt: csat.feedbackPrompt,
  thankYou: csat.thankYou,
  labels: csat.labels[csat.ratingScale],
});

const FORMATS: Choice<InboxCsat['format']>[] = [
  { value: 'link', label: 'Link-based' },
  { value: 'embedded', label: 'Embedded CSAT' },
];

const SENDING_TYPES: Choice<InboxCsat['sendingType']>[] = [
  { value: 'automatic', label: 'Automatic' },
  { value: 'agent', label: 'Agent Controlled' },
];

export const REMINDER_DELAY: DurationRow<'delay'>[] = [
  { key: 'delay', label: 'CSAT reminder time delay', description: 'Remind the customer after this long without a rating.' },
];

export const SCALES: Choice<InboxCsat['ratingScale']>[] = [
  { value: '2', label: '2 stars' },
  { value: '3', label: '3 stars' },
  { value: '5', label: '5 stars' },
];

export type CsatSending = Pick<InboxCsat, 'format' | 'sendingType' | 'sendWhenAutoResolved' | 'sendOutOfOffice'>;

/** How and when a survey goes out. `children` (the rating scale) sits between the two kinds of row. */
export function SendingRows({
  value,
  off = false,
  onChange,
  children,
}: {
  value: CsatSending;
  off?: boolean;
  onChange: (patch: Partial<CsatSending>) => void;
  children?: ReactNode;
}) {
  return (
    <>
      <RadioRow
        label="CSAT format"
        description="Send the survey as a link, or embed the rating in the conversation."
        choices={FORMATS}
        value={value.format}
        off={off}
        onChange={(format) => onChange({ format })}
      />
      <RadioRow
        label="CSAT sending type"
        description="Send automatically on resolution, or let the agent decide when."
        choices={SENDING_TYPES}
        value={value.sendingType}
        off={off}
        onChange={(sendingType) => onChange({ sendingType })}
      />
      {children}
      <SwitchRow
        label="Send CSAT message for auto resolved agent conversations"
        description="Also survey auto resolved conversations."
        checked={value.sendWhenAutoResolved}
        off={off}
        onChange={(sendWhenAutoResolved) => onChange({ sendWhenAutoResolved })}
      />
      <SwitchRow
        label="Send CSAT during Out Of Office (OOO) hours"
        description="Keep sending surveys outside your business hours."
        checked={value.sendOutOfOffice}
        off={off}
        onChange={(sendOutOfOffice) => onChange({ sendOutOfOffice })}
      />
    </>
  );
}

/** The server's limits: 1 day on WhatsApp, whose replies close after that, and 3 days elsewhere. 'any' may include WhatsApp. */
export function reminderDelayError({ days, hours, minutes }: InboxDuration, channel: InboxType | 'any'): string | undefined {
  const delayMinutes = days * 1440 + hours * 60 + minutes;
  const maxDays = channel === 'whatsapp' || channel === 'any' ? 1 : 3;
  return delayMinutes > 0 && delayMinutes <= maxDays * 1440 ? undefined : `Use 1 minute to ${maxDays === 1 ? '1 day' : `${maxDays} days`}.`;
}

/** Why the server would reject these CSAT settings, keyed by field. Only what's on screen counts. */
export function csatProblems(csat: InboxCsat, channel: InboxType): Record<string, string> {
  if (!csat.enabled) return {};
  const scale = csat.ratingScale;
  // Whatever is left empty falls back to the built-in text, so only what's typed can be wrong.
  const all = contentErrors(defaultContent(csat), scale, channel, { optional: true, fallback: builtInContent(scale).labels });
  const buttons = csat.format === 'embedded' && channel !== 'email';
  const errors = Object.fromEntries(
    Object.entries(all).filter(([key]) => buttons || key === 'message' || key === 'reminderMessage'),
  );
  if (!csat.reminder.enabled) {
    delete errors.reminderMessage;
    return errors;
  }
  if (!csat.reminder.message.trim()) errors.reminderMessage = 'Enter a value. The reminder needs a message.';
  const delayError = reminderDelayError(csat.reminder.delay, channel);
  if (delayError) errors.delay = delayError;
  return errors;
}

/** The CSAT configuration this inbox takes its survey text and scale from. */
export interface SharedSurvey {
  name: string;
  onOpen: () => void;
}

export function CsatTab({
  value,
  channel,
  onChange,
  variants,
  sharedSurvey,
}: {
  value: InboxCsat;
  channel: InboxType;
  onChange: (next: InboxCsat) => void;
  variants?: CsatVariantsProps;
  sharedSurvey?: SharedSurvey;
}) {
  const off = !value.enabled;
  const reminder = value.reminder;
  const scale = value.ratingScale;
  const set = (patch: Partial<InboxCsat>) => onChange({ ...value, ...patch });
  const setReminder = (patch: Partial<InboxCsat['reminder']>) => set({ reminder: { ...reminder, ...patch } });
  // Email gets neither rating buttons nor variants.
  const buttons = value.format === 'embedded' && channel !== 'email';
  const scaleLocked = value.variants.some((v) => v.on);
  const builtIn = builtInContent(scale);
  const errors = csatProblems(value, channel);
  const orBuiltIn = (mine: string, theirs: string) => (mine.trim() ? undefined : theirs);
  // A shared configuration replaces the Default CSAT, so it is folded away, unless it holds an error.
  const [defaultOpen, setDefaultOpen] = useState(false);
  const defaultInvalid = Object.keys(errors).some((key) => key !== 'delay' && key !== 'reminderMessage');
  const defaultSection = (
    <section className="lc-inbs__group" aria-label="Default CSAT">
      <SectionHeading title="Default CSAT" description="What customers get when no variant or configuration applies." />
      <div className="lc-inbs__table">
        <MessageRow
          label="Custom CSAT message"
          description={`Shown to customers with the survey.${buttons ? ' With no name to show, they see “our team” or “there”.' : ''}`}
          value={value.message}
          off={off}
          error={errors.message}
          fallback={orBuiltIn(value.message, builtIn.message)}
          count={questionLength(value.message)}
          max={QUESTION_MAX}
          variables={buttons}
          onChange={(message) => set({ message })}
        />
        {buttons && (
          <>
            <MessageRow
              label="Feedback prompt"
              description="Asks for more detail after a rating."
              value={value.feedbackPrompt}
              off={off}
              error={errors.feedbackPrompt}
              fallback={orBuiltIn(value.feedbackPrompt, builtIn.feedbackPrompt)}
              onChange={(feedbackPrompt) => set({ feedbackPrompt })}
            />
            <MessageRow
              label="Thank-you message"
              description="Closes the survey."
              value={value.thankYou}
              off={off}
              error={errors.thankYou}
              fallback={orBuiltIn(value.thankYou, builtIn.thankYou)}
              onChange={(thankYou) => set({ thankYou })}
            />
            <LabelRows
              scale={scale}
              channel={channel}
              value={value.labels[scale]}
              errors={errors}
              fallback={builtIn.labels}
              whenEmpty
              off={off}
              onChange={(labels) => set({ labels: { ...value.labels, [scale]: labels } })}
            />
          </>
        )}
      </div>
    </section>
  );
  return (
    <>
      {sharedSurvey && (
        <p className="lc-inbs__notice" role="note">
          <button type="button" className="lc-inbs__link" onClick={sharedSurvey.onOpen}>
            {sharedSurvey.name}
          </button>{' '}
          is this inbox's survey, including its format and when it is sent. Turning Agent CSAT off here still stops it.{' '}
          {channel === 'email' ? "An agent's own configuration" : "A matching variant, or an agent's own configuration,"} still replaces its
          text.
        </p>
      )}
      <section className="lc-inbs__group" aria-label="Agent CSAT">
        <SectionHeading
          title="Agent CSAT"
          description="Ask customers to rate the support they got from an agent."
          toggle={{ checked: value.enabled, onChange: (enabled) => set({ enabled }) }}
        />
        <div className="lc-inbs__table">
          <SendingRows value={value} off={off} onChange={set}>
            <RadioRow
              label="CSAT rating scale"
              description={
                scaleLocked
                  ? 'Turn all variants off to change the scale.'
                  : sharedSurvey
                    ? "Used by this inbox's variants and Default CSAT. The configuration above has its own scale."
                    : 'The scale customers use to rate their experience.'
              }
              choices={SCALES}
              value={scale}
              off={off}
              locked={scaleLocked}
              onChange={(ratingScale) => set({ ratingScale })}
            />
          </SendingRows>
        </div>
      </section>

      {sharedSurvey ? (
        <details
          className="lc-inbs__fold"
          open={defaultOpen || defaultInvalid}
          onToggle={(e) => setDefaultOpen(e.currentTarget.open)}
        >
          <summary>Default CSAT, used if you remove the configuration</summary>
          {defaultSection}
        </details>
      ) : (
        defaultSection
      )}

      <DurationSection
        title="Enable CSAT reminder"
        description={
          sharedSurvey
            ? "The configuration's reminder timing and message are used while it applies."
            : "Nudge customers who haven't answered the survey yet."
        }
        toggle={{ checked: reminder.enabled, onChange: (enabled) => setReminder({ enabled }) }}
        rows={REMINDER_DELAY}
        values={{ delay: reminder.delay }}
        onChange={({ delay }) => setReminder({ delay })}
        errors={{ delay: errors.delay }}
      >
        <MessageRow
          label="CSAT reminder message"
          description={
            sharedSurvey
              ? "The configuration's reminder message is sent instead of this one."
              : "Sent with the reminder to customers who haven't rated yet."
          }
          value={reminder.message}
          off={!reminder.enabled}
          variables={buttons}
          error={errors.reminderMessage}
          onChange={(message) => setReminder({ message })}
        />
      </DurationSection>

      {variants && channel !== 'email' && (
        <CsatVariantsSection {...variants} csat={value} onChange={(next) => set({ variants: next })} />
      )}
    </>
  );
}
