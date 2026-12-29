/**
 * CSAT configurations: named surveys assigned to inboxes, agents or bots. Which one a customer
 * gets is decided in docs/adr/0006; the backend sends surveys, the prototype only edits them.
 */
import type { CsatFlowKey, CsatRatingScale, CsatTimeDelay } from '../BotCsatSettings';
import {
  contentErrors,
  emptyLabels,
  upsert,
  type CsatContent,
  type CsatLabels,
  type CsatVariant,
  type RatingScale,
} from '../InboxSettings/csatVariants';
import type { IconName } from '../iconPaths';
import { reminderDelayError, type CsatSending, type InboxCsat } from '../InboxSettings/InboxCsatTab';

export type CsatConfigType = 'inbox' | 'agent' | 'bot';

export const TYPE_LABEL: Record<CsatConfigType, string> = { inbox: 'Inbox', agent: 'Agent', bot: 'Bot' };

export const PLURAL: Record<CsatConfigType, string> = { inbox: 'inboxes', agent: 'agents', bot: 'bots' };

export const TYPE_ICON: Record<CsatConfigType, IconName> = { inbox: 'inbox', agent: 'user', bot: 'robot' };

/** What the URL calls a configuration that isn't saved yet: its type travels with it. */
export const newConfigId = (type: CsatConfigType) => `new-${type}`;
export const newConfigType = (id: string) => (Object.keys(TYPE_LABEL) as CsatConfigType[]).find((type) => newConfigId(type) === id);

/** A configuration can reach any channel, so it is held to the strictest limits of all of them. */
export const ANY_CHANNEL = 'any';

/** What the customer reads, for Inbox and Agent configurations. */
export interface Survey extends Omit<CsatContent, 'labels'> {
  scale: RatingScale;
  /** Kept per scale, so switching the scale and back loses nothing. */
  labels: Record<RatingScale, CsatLabels>;
}

/** The Bot CSAT page's fields, for Bot configurations. */
export interface BotSurvey {
  flows: Record<CsatFlowKey, boolean>;
  ratingScale: CsatRatingScale;
  csatDelay: CsatTimeDelay;
  reminderDelay: CsatTimeDelay;
}

export type Reminder = Omit<InboxCsat['reminder'], 'message'>;

export const DEFAULT_REMINDER: Reminder = { enabled: true, delay: { days: 0, hours: 1, minutes: 0 } };

export const DEFAULT_SENDING: CsatSending = {
  format: 'embedded',
  sendingType: 'automatic',
  sendWhenAutoResolved: false,
  sendOutOfOffice: false,
};

export interface CsatConfig {
  id: string;
  name: string;
  /** What it is for, in the admin's words; may be empty. Customers never see it. */
  description: string;
  type: CsatConfigType;
  /** Ids of the inboxes, agents or bots it is assigned to, by `type`. */
  targets: string[];
  /** Read for Inbox and Agent configurations. */
  survey: Survey;
  /** Read for Inbox configurations: replaces the inbox's format, sending type and when it is sent. */
  sending: CsatSending;
  /** Read for Inbox configurations: replaces the inbox's reminder timing. */
  reminder: Reminder;
  /** Read for Inbox configurations: sent instead of `survey` when a conversation's custom field matches. */
  variants: CsatVariant[];
  /** Read for Bot configurations. */
  bot: BotSurvey;
}

export const emptySurvey = (): Survey => ({
  scale: '5',
  message: '',
  reminderMessage: '',
  feedbackPrompt: '',
  thankYou: '',
  labels: { '2': emptyLabels('2'), '3': emptyLabels('3'), '5': emptyLabels('5') },
});

export const surveyContent = (survey: Survey): CsatContent => ({ ...survey, labels: survey.labels[survey.scale] });

/** `survey` with `content` as its text at its current scale. */
export const withContent = (survey: Survey, { labels, ...text }: Partial<CsatContent>): Survey => ({
  ...survey,
  ...text,
  labels: labels ? { ...survey.labels, [survey.scale]: labels } : survey.labels,
});

export const configFor = (configs: CsatConfig[], type: CsatConfigType, targetId: string) =>
  configs.find((c) => c.type === type && c.targets.includes(targetId));

/** The targets that saving `next` would take off another configuration. */
export const movedTargets = (configs: CsatConfig[], next: CsatConfig) => {
  const others = configs.filter((c) => c.id !== next.id);
  return next.targets.flatMap((id) => {
    const from = configFor(others, next.type, id);
    return from ? [{ id, from: from.name }] : [];
  });
};

/** `next` added or replaced. A target has one configuration, so it leaves any other one. */
export function saveConfig(configs: CsatConfig[], next: CsatConfig): CsatConfig[] {
  const taken = new Set(next.targets);
  const rest = configs.map((c) =>
    c.id !== next.id && c.type === next.type ? { ...c, targets: c.targets.filter((t) => !taken.has(t)) } : c,
  );
  return upsert(rest, next);
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Long enough to describe a survey, short enough to read in a list row or a notice. */
export const NAME_MAX = 60;

export const DESCRIPTION_LIMIT = 120;

/** Why it can't be saved, keyed by field; empty when it is fine. */
export function configErrors(draft: CsatConfig, others: CsatConfig[]): Record<string, string> {
  const errors = draft.type === 'bot' ? {} : contentErrors(surveyContent(draft.survey), draft.survey.scale, ANY_CHANNEL);
  // A link-based survey shows only these two texts, so nothing else can be wrong.
  if (draft.type === 'inbox' && draft.sending.format === 'link') {
    for (const key of Object.keys(errors)) if (key !== 'message' && key !== 'reminderMessage') delete errors[key];
  }
  const delayError = draft.type === 'inbox' && draft.reminder.enabled && reminderDelayError(draft.reminder.delay, ANY_CHANNEL);
  if (delayError) errors.delay = delayError;
  // A bot sends a survey only after one of these flows.
  if (draft.type === 'bot' && !Object.values(draft.bot.flows).some(Boolean)) errors.flows = 'Choose at least one flow.';
  if (!draft.name.trim()) errors.name = 'Enter a name for this configuration.';
  else if (draft.name.trim().length > NAME_MAX) errors.name = `Use ${NAME_MAX} characters or fewer.`;
  else if (others.some((c) => sameName(c.name, draft.name))) errors.name = 'Another configuration already has this name.';
  if (draft.description.trim().length > DESCRIPTION_LIMIT) errors.description = `Use ${DESCRIPTION_LIMIT} characters or fewer.`;
  return errors;
}

/** One line under the name in the list: the rating scale, then what tells this survey apart. */
export function configSummary({ type, survey, bot }: CsatConfig): string {
  if (type !== 'bot') return [`${survey.scale} stars`, survey.message.trim()].filter(Boolean).join(' · ');
  const flows = Object.values(bot.flows).filter(Boolean).length;
  return `${bot.ratingScale} stars · ${flows} ${flows === 1 ? 'flow' : 'flows'}`;
}

/** A copy with a free name and nothing assigned. */
export function cloneConfig(config: CsatConfig, configs: CsatConfig[], id: string): CsatConfig {
  const copyName = (n: number) => {
    const suffix = n > 1 ? ` copy ${n}` : ' copy';
    // Cut to the name limit without leaving half an emoji.
    const base = config.name.slice(0, NAME_MAX - suffix.length).replace(/[\uD800-\uDBFF]$/, '');
    return base.trimEnd() + suffix;
  };
  let n = 1;
  while (configs.some((c) => sameName(c.name, copyName(n)))) n++;
  return { ...config, id, name: copyName(n), targets: [] };
}
