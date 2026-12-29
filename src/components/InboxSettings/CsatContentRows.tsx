/**
 * The text rows a CSAT is made of: message boxes, and a title (plus description, for WhatsApp
 * lists) per rating. `CsatContentSections` is the whole text of a variant or CSAT configuration.
 */
import { useId, useRef, type ReactNode } from 'react';
import { Button } from '../Button';
import {
  DESCRIPTION_MAX,
  LIST_TEXTS,
  QUESTION_MAX,
  SCALE_RATINGS,
  VARIABLES,
  fillEmpty,
  questionLength,
  titleMax,
  usesList,
  type CsatContent,
  type CsatLabels,
  type RatingScale,
} from './csatVariants';
import { SectionHeading } from './InboxSettingsSections';

interface FieldProps {
  value: string;
  onChange: (next: string) => void;
  error?: string;
  /** The Default CSAT's text, shown beneath a variant's field to translate from. */
  fallback?: string;
  off?: boolean;
}

/** Error on the left, character count on the right, then the default text. */
export function FieldNotes({ id, error, count, max, fallback }: { id: string; error?: string; count?: number; max?: number; fallback?: string }) {
  return (
    <div id={id} className="lc-inbs__notes">
      {(error || max) && (
        <div className="lc-inbs__meta">
          <span className="lc-inbs__error">{error}</span>
          {max && (
            <span className="lc-inbs__counter" data-over={(count ?? 0) > max || undefined}>
              {count}/{max}
            </span>
          )}
        </div>
      )}
      {fallback && (
        <p className="lc-inbs__default">
          Default: <bdi>{fallback}</bdi>
        </p>
      )}
    </div>
  );
}

export function MessageRow({
  label,
  description,
  value,
  onChange,
  error,
  fallback,
  off = false,
  count,
  max,
  variables = true,
}: FieldProps & { label: string; description: string; count?: number; max?: number; /** Offer to insert names. */ variables?: boolean }) {
  const id = useId();
  const notesId = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  const insert = (token: string) => {
    const box = ref.current;
    const start = box?.selectionStart ?? value.length;
    onChange(value.slice(0, start) + token + value.slice(box?.selectionEnd ?? start));
    // After React has written the new value, which would otherwise leave the caret at the end.
    requestAnimationFrame(() => {
      box?.focus();
      box?.setSelectionRange(start + token.length, start + token.length);
    });
  };
  return (
    <div className="lc-inbs__row lc-inbs__row--top" data-disabled={off}>
      <div className="lc-inbs__row-label">
        <label className="lc-inbs__label" htmlFor={id}>{label}</label>
        <p className="lc-inbs__row-desc">{description}</p>
      </div>
      <div className="lc-inbs__field">
        <textarea
          ref={ref}
          id={id}
          className="lc-inbs__input lc-inbs__textarea"
          rows={3}
          dir="auto"
          value={value}
          disabled={off}
          aria-invalid={error ? true : undefined}
          aria-describedby={notesId}
          onChange={(e) => onChange(e.currentTarget.value)}
        />
        {variables && (
          <div className="lc-inbs__vars" role="group" aria-label={`Insert into ${label.toLowerCase()}`}>
            {VARIABLES.map((v) => (
              <Button key={v.token} variant="default" size="xs" textTransform="none" disabled={off} onClick={() => insert(v.token)}>
                + {v.label}
              </Button>
            ))}
          </div>
        )}
        <FieldNotes id={notesId} error={error} count={count} max={max} fallback={fallback} />
      </div>
    </div>
  );
}

/**
 * A one-line text of up to `max` characters, with its own small label. No `maxLength`: it would cut a
 * pasted translation short without saying so, so the count turns red and the error shows instead.
 */
function LabelInput({ label, name, max, value, onChange, error, fallback, off }: FieldProps & { label: string; name: string; max: number }) {
  const id = useId();
  const notesId = useId();
  return (
    <div className="lc-inbs__field">
      <label className="lc-inbs__field-label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="lc-inbs__input"
        aria-label={`${name} ${label.toLowerCase()}`}
        dir="auto"
        value={value}
        disabled={off}
        aria-invalid={error ? true : undefined}
        aria-describedby={notesId}
        onChange={(e) => onChange(e.currentTarget.value)}
      />
      <FieldNotes id={notesId} error={error} count={value.length} max={max} fallback={fallback} />
    </div>
  );
}

export function LabelRows({
  scale,
  channel,
  value,
  onChange,
  errors,
  fallback,
  whenEmpty = false,
  off = false,
}: {
  scale: RatingScale;
  channel: string;
  value: CsatLabels;
  onChange: (next: CsatLabels) => void;
  errors: Record<string, string>;
  fallback?: CsatLabels;
  /** Show a fallback only under fields still empty. */
  whenEmpty?: boolean;
  off?: boolean;
}) {
  const under = (mine: string, theirs: string | undefined) => (whenEmpty && mine.trim() ? undefined : theirs);
  const list = usesList(scale, channel);
  const ratings = SCALE_RATINGS[scale];
  return (
    <>
      {ratings.map((rating, i) => {
        const label = value.ratings[rating] ?? { title: '', description: '' };
        const set = (patch: Partial<typeof label>) => onChange({ ...value, ratings: { ...value.ratings, [rating]: { ...label, ...patch } } });
        return (
          <div key={rating} className="lc-inbs__row lc-inbs__row--top" data-disabled={off}>
            <div className="lc-inbs__row-label">
              <span className="lc-inbs__label">Rating {rating}</span>
              <p className="lc-inbs__row-desc">
                {i === 0 ? 'The best rating.' : i === ratings.length - 1 ? 'The worst rating.' : 'In between.'}
              </p>
            </div>
            <div className="lc-inbs__field">
              <LabelInput
                label="Label"
                name={`Rating ${rating}`}
                max={titleMax(scale, channel)}
                value={label.title}
                off={off}
                error={errors[`title-${rating}`]}
                fallback={under(label.title, fallback?.ratings[rating]?.title)}
                onChange={(title) => set({ title })}
              />
              {list && (
                <LabelInput
                  label="Description"
                  name={`Rating ${rating}`}
                  max={DESCRIPTION_MAX}
                  value={label.description}
                  off={off}
                  error={errors[`description-${rating}`]}
                  fallback={under(label.description, fallback?.ratings[rating]?.description)}
                  onChange={(description) => set({ description })}
                />
              )}
            </div>
          </div>
        );
      })}
      {list && (
        <div className="lc-inbs__row lc-inbs__row--top" data-disabled={off}>
          <div className="lc-inbs__row-label">
            <span className="lc-inbs__label">WhatsApp list texts</span>
            <p className="lc-inbs__row-desc">The button and headings of the list customers pick a rating from.</p>
          </div>
          <div className="lc-inbs__field">
            {LIST_TEXTS.map(({ key, label, max }) => (
              <LabelInput
                key={key}
                label={label}
                name="WhatsApp"
                max={max}
                value={value[key]}
                off={off}
                error={errors[key]}
                fallback={under(value[key], fallback?.[key])}
                onChange={(text) => onChange({ ...value, [key]: text })}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** Every text of a survey that needs all of them: the messages, then the rating labels. */
export function CsatContentSections({
  content,
  scale,
  channel,
  errors,
  fallback,
  messagesDescription,
  labelsDescription = 'What customers see for each rating.',
  before,
  buttons = true,
  onChange,
}: {
  content: CsatContent;
  scale: RatingScale;
  channel: string;
  errors: Record<string, string>;
  /** The default text shown under each field, and copied by the button. */
  fallback: CsatContent;
  messagesDescription: string;
  labelsDescription?: string;
  /** Rows above the messages, e.g. the rating scale. */
  before?: ReactNode;
  /** A link-based survey has no rating buttons, so only the question and reminder. */
  buttons?: boolean;
  onChange: (patch: Partial<CsatContent>) => void;
}) {
  return (
    <>
      <section className="lc-inbs__group" aria-label="Messages">
        <SectionHeading
          title="Messages"
          description={messagesDescription}
          action={
            <Button variant="default" size="sm" textTransform="none" onClick={() => onChange(fillEmpty(content, fallback))}>
              Copy default text to empty fields
            </Button>
          }
        />
        <div className="lc-inbs__table">
          {before}
          <MessageRow
            label="Question"
            description="Asks for the rating. Each variable counts as 100 characters. With no name to show, customers see “our team” or “there”."
            value={content.message}
            error={errors.message}
            fallback={fallback.message}
            count={questionLength(content.message)}
            max={QUESTION_MAX}
            onChange={(message) => onChange({ message })}
          />
          <MessageRow
            label="Reminder"
            description="Sent if the customer hasn't rated yet."
            value={content.reminderMessage}
            error={errors.reminderMessage}
            fallback={fallback.reminderMessage}
            onChange={(reminderMessage) => onChange({ reminderMessage })}
          />
          {buttons && (
            <>
              <MessageRow
                label="Feedback prompt"
                description="Asks for more detail after a rating."
                value={content.feedbackPrompt}
                error={errors.feedbackPrompt}
                fallback={fallback.feedbackPrompt}
                onChange={(feedbackPrompt) => onChange({ feedbackPrompt })}
              />
              <MessageRow
                label="Thank-you message"
                description="Closes the survey."
                value={content.thankYou}
                error={errors.thankYou}
                fallback={fallback.thankYou}
                onChange={(thankYou) => onChange({ thankYou })}
              />
            </>
          )}
        </div>
      </section>

      {buttons && (
        <section className="lc-inbs__group" aria-label="Rating labels">
          <SectionHeading title="Rating labels" description={labelsDescription} />
          <div className="lc-inbs__table">
            <LabelRows
              scale={scale}
              channel={channel}
              value={content.labels}
              errors={errors}
              fallback={fallback.labels}
              onChange={(labels) => onChange({ labels })}
            />
          </div>
        </section>
      )}
    </>
  );
}
