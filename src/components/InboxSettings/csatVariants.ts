/**
 * CSAT variants: an inbox's alternative survey texts, each sent instead of the Default CSAT when a
 * conversation's custom field matches. Limits and rules mirror the backend (limechat#366).
 */
export type RatingScale = '2' | '3' | '5';

export const SCALE_RATINGS: Record<RatingScale, readonly string[]> = {
  '2': ['2', '1'],
  '3': ['3', '2', '1'],
  '5': ['5', '4', '3', '2', '1'],
};

export interface RatingLabel {
  title: string;
  /** Only sent in WhatsApp's five-point list. */
  description: string;
}

/** `listButton` and below are also only sent in WhatsApp's five-point list. */
export interface CsatLabels {
  ratings: Record<string, RatingLabel>;
  listButton: string;
  listFooter: string;
  listSection: string;
  textInstruction: string;
}

export interface CsatContent {
  message: string;
  reminderMessage: string;
  feedbackPrompt: string;
  thankYou: string;
  labels: CsatLabels;
}

export interface CsatVariant extends CsatContent {
  id: string;
  name: string;
  on: boolean;
  fieldId: string;
  optionId: string;
  /** The rating scale the labels were written for. */
  scale: RatingScale;
}

/** A single-select conversation custom field attached to the inbox. */
export interface CsatField {
  id: string;
  name: string;
  options: { id: string; label: string }[];
}

export const LIST_TEXTS = [
  { key: 'listButton', label: 'List button', max: 20 },
  { key: 'listFooter', label: 'List footer', max: 60 },
  { key: 'listSection', label: 'List section title', max: 24 },
  { key: 'textInstruction', label: 'Text instruction', max: 200 },
] as const;

export const DESCRIPTION_MAX = 72;
export const QUESTION_MAX = 1022;
export const VARIABLES = [
  { token: '{{agent_name}}', label: 'Agent name' },
  { token: '{{contact_name}}', label: 'Contact name' },
] as const;
/** The backend counts each variable as this many characters towards the question's limit. */
const VARIABLE_LENGTH = 100;

/** `'any'` is a CSAT configuration, which can reach every channel and so meets the strictest limits. */
export const usesList = (scale: RatingScale, channel: string) => scale === '5' && (channel === 'whatsapp' || channel === 'any');
/** A list row takes 24 characters; a button, which is what Messenger and Instagram always use, 20. */
export const titleMax = (scale: RatingScale, channel: string) =>
  scale === '5' && !['facebook', 'instagram', 'any'].includes(channel) ? 24 : 20;
export const questionLength = (text: string) => text.replace(/\{\{\s*\w+\s*\}\}/g, 'x'.repeat(VARIABLE_LENGTH)).length;

const LABEL_TEXT: Record<RatingScale, Record<string, [title: string, description: string]>> = {
  '2': { '2': ['Good', 'Happy with the support'], '1': ['Bad', 'Not happy with the support'] },
  '3': { '3': ['Good', 'Happy'], '2': ['Okay', 'Neither happy nor unhappy'], '1': ['Bad', 'Unhappy'] },
  '5': {
    '5': ['Excellent', 'Very satisfied'],
    '4': ['Good', 'Satisfied'],
    '3': ['Okay', 'Neutral'],
    '2': ['Bad', 'Dissatisfied'],
    '1': ['Very bad', 'Very dissatisfied'],
  },
};

const buildLabels = (scale: RatingScale, text: (rating: string) => RatingLabel, list: Omit<CsatLabels, 'ratings'>): CsatLabels => ({
  ratings: Object.fromEntries(SCALE_RATINGS[scale].map((rating) => [rating, text(rating)])),
  ...list,
});

export const emptyLabels = (scale: RatingScale): CsatLabels =>
  buildLabels(scale, () => ({ title: '', description: '' }), { listButton: '', listFooter: '', listSection: '', textInstruction: '' });

export const defaultLabels = (scale: RatingScale): CsatLabels =>
  buildLabels(scale, (rating) => ({ title: LABEL_TEXT[scale][rating][0], description: LABEL_TEXT[scale][rating][1] }), {
    listButton: 'Rate Now',
    listFooter: 'Choose your rating',
    listSection: 'Your rating',
    textInstruction: 'Please rate your experience',
  });

/** What customers get for anything the Default CSAT leaves empty. */
export const builtInContent = (scale: RatingScale): CsatContent => ({
  message: 'Please rate your conversation.',
  reminderMessage: "We'd still love to hear how we did. Please rate your conversation.",
  feedbackPrompt: 'We appreciate your rating. Could you please share more about your experience with our agent?',
  thankYou: 'Thank you for your valuable feedback',
  labels: defaultLabels(scale),
});

/** Every text of `content` passed through `pick`, alongside the same text of `other`. */
function mapContent<T extends CsatContent>(content: T, other: CsatContent, pick: (mine: string, theirs: string) => string): T {
  const { labels } = content;
  return {
    ...content,
    message: pick(content.message, other.message),
    reminderMessage: pick(content.reminderMessage, other.reminderMessage),
    feedbackPrompt: pick(content.feedbackPrompt, other.feedbackPrompt),
    thankYou: pick(content.thankYou, other.thankYou),
    labels: {
      ratings: Object.fromEntries(
        Object.entries(other.labels.ratings).map(([rating, theirs]) => {
          const mine = labels.ratings[rating];
          return [rating, { title: pick(mine?.title ?? '', theirs.title), description: pick(mine?.description ?? '', theirs.description) }];
        }),
      ),
      listButton: pick(labels.listButton, other.labels.listButton),
      listFooter: pick(labels.listFooter, other.labels.listFooter),
      listSection: pick(labels.listSection, other.labels.listSection),
      textInstruction: pick(labels.textInstruction, other.labels.textInstruction),
    },
  };
}

/** Puts `from`'s text in every field still empty; typed text is kept. */
export const fillEmpty = <T extends CsatContent>(content: T, from: CsatContent): T =>
  mapContent(content, from, (mine, theirs) => (mine.trim() ? mine : theirs));

/** Without the stray spaces and line ends that pasting leaves behind. */
export const trimContent = <T extends CsatContent>(content: T): T => mapContent(content, content, (mine) => mine.trim());

const MESSAGE_KEYS = ['message', 'reminderMessage', 'feedbackPrompt', 'thankYou'] as const;

/** A name in braces that isn't one of ours, or braces that don't pair up. */
function variableError(text: string): string {
  const unknown = [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].find((m) => !VARIABLES.some((v) => v.token === `{{${m[1]}}}`));
  const supported = VARIABLES.map((v) => v.token).join(' or ');
  if (unknown) return `${unknown[0]} isn't a variable. Use ${supported}.`;
  return /\{\{|\}\}/.test(text.replace(/\{\{\s*\w+\s*\}\}/g, '')) ? `Check the braces. Use ${supported}.` : '';
}

/**
 * Why each field of a CSAT's content would be rejected, keyed by field; empty when it is fine.
 * A variant needs every field. The Default CSAT passes `optional`, since whatever it leaves empty
 * falls back to the built-in text, whose titles (`fallback`) still count towards duplicates.
 */
export function contentErrors(
  content: CsatContent,
  scale: RatingScale,
  channel: string,
  { optional = false, fallback }: { optional?: boolean; fallback?: CsatLabels } = {},
): Record<string, string> {
  const errors: Record<string, string> = {};
  const check = (key: string, value: string, max?: number) => {
    if (!value.trim()) {
      if (!optional) errors[key] = 'Enter a value.';
    } else if (max && value.trim().length > max) errors[key] = `Use ${max} characters or fewer.`;
  };
  const checkLabel = (key: string, value: string, max: number) => {
    check(key, value, max);
    if (/\{\{|\}\}/.test(value)) errors[key] = "Labels can't use variables.";
  };
  for (const key of MESSAGE_KEYS) {
    check(key, content[key]);
    const bad = variableError(content[key]);
    if (bad) errors[key] = bad;
  }
  if (questionLength(content.message) > QUESTION_MAX)
    errors.message = `Too long. The limit is ${QUESTION_MAX}, and each variable counts as ${VARIABLE_LENGTH}.`;

  const list = usesList(scale, channel);
  const titles = new Set<string>();
  for (const rating of SCALE_RATINGS[scale]) {
    const { title = '', description = '' } = content.labels.ratings[rating] ?? {};
    checkLabel(`title-${rating}`, title, titleMax(scale, channel));
    const same = (title.trim() || fallback?.ratings[rating]?.title || '').toLowerCase();
    if (same && titles.has(same)) errors[`title-${rating}`] = 'Each rating needs a different label.';
    titles.add(same);
    if (list) checkLabel(`description-${rating}`, description, DESCRIPTION_MAX);
  }
  if (list) for (const { key, max } of LIST_TEXTS) checkLabel(key, content.labels[key], max);
  return errors;
}

export function variantErrors(draft: CsatVariant, others: CsatVariant[], channel: string, fields: CsatField[]): Record<string, string> {
  const errors = contentErrors(draft, draft.scale, channel);
  const name = draft.name.trim().toLowerCase();
  if (!name) errors.name = 'Enter a name for this variant.';
  else if (others.some((v) => v.name.trim().toLowerCase() === name)) errors.name = 'Another variant already has this name.';

  const field = fields.find((f) => f.id === draft.fieldId);
  // Even a variant whose own field has gone counts here until it is switched off.
  const clash = draft.on ? others.find((v) => v.on && v.fieldId !== draft.fieldId) : undefined;
  if (!field) errors.field = 'Choose a custom field.';
  else if (clash) errors.field = `${clash.name} is on and uses a different field. Turn it off first.`;
  if (!field?.options.some((o) => o.id === draft.optionId)) errors.option = 'Choose an option.';
  else if (draft.on && others.some((v) => v.on && v.fieldId === draft.fieldId && v.optionId === draft.optionId))
    errors.option = 'A variant that is on already uses this option.';
  return errors;
}

export interface VariantStatus {
  /** e.g. "Language = Hindi", or what has gone missing. */
  condition: string;
  needsUpdate: boolean;
  /** Why customers aren't getting this variant although it looks set up; '' when nothing is wrong. */
  notSent: string;
  /** Why it can't be switched on; '' when it can. */
  blocked: string;
}

export function variantStatus(
  variant: CsatVariant,
  others: CsatVariant[],
  csat: { enabled: boolean; format: 'link' | 'embedded'; ratingScale: RatingScale },
  fields: CsatField[],
): VariantStatus {
  const field = fields.find((f) => f.id === variant.fieldId);
  const option = field?.options.find((o) => o.id === variant.optionId);
  const needsUpdate = variant.scale !== csat.ratingScale;
  const activeElsewhere = others.find((v) => v.on && v.fieldId !== variant.fieldId);
  const sameOption = others.find((v) => v.on && v.fieldId === variant.fieldId && v.optionId === variant.optionId);
  const missing = !field ? 'Field removed or turned off' : !option ? 'Option removed' : '';

  const link = csat.format === 'link' ? 'Variants need Embedded CSAT.' : '';

  const notSent = !csat.enabled
    ? 'CSAT is off.'
    : link ||
      (variant.on && missing ? 'Its condition no longer exists.' : variant.on && needsUpdate ? 'The rating scale has changed.' : '');
  const blocked = link
    ? link
    : missing
      ? 'Edit it and choose another condition.'
      : needsUpdate
        ? 'Edit its rating labels for the new scale.'
        : activeElsewhere
          ? `The variants that are on use ${fields.find((f) => f.id === activeElsewhere.fieldId)?.name ?? 'a different field'}.`
          : sameOption
            ? `${sameOption.name} already uses this option.`
            : '';

  return { condition: missing || `${field?.name} = ${option?.label}`, needsUpdate, notSent, blocked };
}

/** `item` in place of the one with its id, or added at the end. */
export const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
