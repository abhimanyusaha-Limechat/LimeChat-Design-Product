/**
 * Auto-merge rules: their shape, what makes one valid, how one reads in plain language, and what a
 * list of them would have done to past tickets. No React here; the screens only render this.
 */

/** Closed, merged and internal tickets are never checked, so a rule can't ask for them. */
export type RuleTicketStatus = 'open' | 'bot' | 'waiting' | 'follow-up' | 'resolved';
export type TextOperator = 'equals' | 'not-equals' | 'contains' | 'blank' | 'not-blank';
/** `field:<id>` is one of the account's custom fields. */
export type TextField = 'email.subject' | 'email.body' | 'email.sender' | 'ticket.labels' | `field:${string}`;

export interface StatusCondition {
  id: string;
  kind: 'status';
  statuses: RuleTicketStatus[];
  /** Limits Resolved tickets; ignored unless `resolved` is picked. */
  resolvedWithinDays: number;
}
export interface CreatedCondition {
  id: string;
  kind: 'created';
  amount: number;
  unit: 'hours' | 'days';
}
export interface TextCondition {
  id: string;
  kind: 'text';
  field: TextField;
  operator: TextOperator;
  /** Fixed text, variables, or both. Unused by `blank` and `not-blank`. */
  value: string;
}
export type RuleCondition = StatusCondition | CreatedCondition | TextCondition;

export type AiOutputType = 'score' | 'yes-no' | 'choice' | 'text';
export interface AiOutput {
  id: string;
  /** Used as `{{ai.<name>}}`. */
  name: string;
  type: AiOutputType;
  /** The values a `choice` can return. */
  options: string[];
}
export type AiOperator = 'equals' | 'at-least' | 'at-most';
export interface AiCondition {
  id: string;
  /** An `AiOutput` id, so renaming a value keeps its conditions. */
  outputId: string;
  operator: AiOperator;
  value: string;
}
export interface AiStep {
  prompt: string;
  outputs: AiOutput[];
  conditions: AiCondition[];
}

/** `null` means the action is off. */
export interface RuleActions {
  merge: boolean;
  /** Only sent with a merge: it tells the customer which ticket is handling their email. */
  pointerEmail: boolean;
  label: string | null;
  field: { id: string; value: string } | null;
  note: string | null;
}

export interface AutoMergeRule {
  id: string;
  name: string;
  enabled: boolean;
  /** Why the system switched the rule off. It stays off until the rule is edited. */
  offReason?: string;
  inboxes: 'all' | string[];
  /** All must be true. */
  conditions: RuleCondition[];
  ai: AiStep | null;
  actions: RuleActions;
}

export interface Named {
  id: string;
  name: string;
}

export const STATUS_LABEL: Record<RuleTicketStatus, string> = {
  open: 'Open',
  bot: 'Bot',
  waiting: 'Waiting',
  'follow-up': 'Follow-up',
  resolved: 'Resolved',
};
export const TEXT_FIELD_LABEL: Record<Exclude<TextField, `field:${string}`>, string> = {
  'email.subject': 'Email subject',
  'email.body': 'Email body',
  'email.sender': 'Email sender',
  'ticket.labels': 'Ticket labels',
};
export const TEXT_OPERATOR_LABEL: Record<TextOperator, string> = {
  equals: 'equals',
  'not-equals': 'does not equal',
  contains: 'contains',
  blank: 'is blank',
  'not-blank': 'is not blank',
};
export const AI_OPERATOR_LABEL: Record<AiOperator, string> = {
  equals: 'equals',
  'at-least': 'is at least',
  'at-most': 'is at most',
};
export const AI_OUTPUT_LABEL: Record<AiOutputType, string> = {
  score: 'Score (0–100)',
  'yes-no': 'Yes / No',
  choice: 'Choice from a list',
  text: 'Text',
};

export const needsValue = (operator: TextOperator) => operator !== 'blank' && operator !== 'not-blank';
/** Only a score can be compared by size. */
export const aiOperatorsFor = (type: AiOutputType): AiOperator[] =>
  type === 'score' ? ['at-least', 'at-most', 'equals'] : ['equals'];
export const defaultAiValue = (output: AiOutput) =>
  output.type === 'score' ? '80' : output.type === 'yes-no' ? 'yes' : output.type === 'choice' ? (output.options[0] ?? '') : '';

/* --- Variables ------------------------------------------------------------ */

export const VARIABLE_GROUPS = [
  {
    label: 'New email',
    variables: [
      { token: 'email.subject', label: 'Subject' },
      { token: 'email.body', label: 'Body' },
      { token: 'email.sender', label: 'Sender' },
      { token: 'email.to', label: 'To' },
      { token: 'email.cc', label: 'CC' },
      { token: 'email.received_time', label: 'Received time' },
    ],
  },
  {
    label: 'Existing ticket',
    variables: [
      { token: 'ticket.number', label: 'Ticket number' },
      { token: 'ticket.subject', label: 'Subject' },
      { token: 'ticket.customer_messages', label: 'Customer messages' },
      { token: 'ticket.status', label: 'Status' },
      { token: 'ticket.labels', label: 'Labels' },
      { token: 'ticket.custom_fields', label: 'Custom fields' },
      { token: 'ticket.created_time', label: 'Created time' },
      { token: 'ticket.last_activity', label: 'Last activity' },
    ],
  },
  {
    label: 'Customer',
    variables: [
      { token: 'contact.name', label: 'Name' },
      { token: 'contact.email', label: 'Email' },
      { token: 'contact.phone', label: 'Phone' },
      { token: 'contact.custom_fields', label: 'Custom fields' },
    ],
  },
] as const;

const KNOWN_TOKENS = new Set<string>(VARIABLE_GROUPS.flatMap((g) => g.variables.map((v) => v.token)));
const VARIABLE = /\{\{\s*([^{}]*?)\s*\}\}/g;

/** Variables in `text` that don't exist. AI values are known only where `aiNames` is passed. */
export const unknownVariables = (text: string, aiNames: readonly string[] = []) =>
  [...text.matchAll(VARIABLE)]
    .map((match) => match[1])
    .filter((token) => !KNOWN_TOKENS.has(token) && !aiNames.some((name) => token === `ai.${name}`));

/* --- Validation ----------------------------------------------------------- */

export type RuleStep = 'name' | 'inboxes' | 'conditions' | 'ai' | 'ai-conditions' | 'actions';
export type RuleErrors = Partial<Record<RuleStep, string[]>>;

const AI_NAME = /^[a-z][a-z0-9_]*$/;
const isPositiveInteger = (n: number) => Number.isInteger(n) && n > 0;

/** What stops the rule from being saved, by form step. Empty when it can be. */
export function validateRule(rule: AutoMergeRule, customFields: readonly Named[]): RuleErrors {
  const errors: RuleErrors = {};
  const fail = (step: RuleStep, message: string) => {
    const list = (errors[step] ??= []);
    if (!list.includes(message)) list.push(message);
  };
  const checkVariables = (step: RuleStep, text: string, aiNames?: readonly string[]) =>
    unknownVariables(text, aiNames).forEach((token) => fail(step, `{{${token}}} isn't a variable you can use here.`));
  const fieldExists = (id: string) => customFields.some((f) => f.id === id);

  if (!rule.name.trim()) fail('name', 'Give the rule a name.');
  if (rule.inboxes !== 'all' && rule.inboxes.length === 0) fail('inboxes', 'Pick at least one inbox.');

  if (rule.conditions.length === 0) fail('conditions', 'Add at least one condition.');
  for (const condition of rule.conditions) {
    if (condition.kind === 'status') {
      if (condition.statuses.length === 0) fail('conditions', 'Pick at least one status.');
      if (condition.statuses.includes('resolved') && !isPositiveInteger(condition.resolvedWithinDays))
        fail('conditions', 'Enter how many days a Resolved ticket stays eligible.');
    } else if (condition.kind === 'created') {
      if (!isPositiveInteger(condition.amount)) fail('conditions', 'Enter how recently the ticket was created.');
    } else {
      if (condition.field.startsWith('field:') && !fieldExists(condition.field.slice(6)))
        fail('conditions', 'A custom field in these conditions was deleted. Pick another field.');
      if (needsValue(condition.operator)) {
        if (!condition.value.trim()) fail('conditions', 'Enter a value to compare with.');
        checkVariables('conditions', condition.value);
      }
    }
  }

  const { ai, actions } = rule;
  if (ai) {
    if (!ai.prompt.trim()) fail('ai', 'Write a prompt for the AI.');
    checkVariables('ai', ai.prompt);
    if (ai.outputs.length === 0) fail('ai', 'Add at least one value for the AI to return.');
    const names = ai.outputs.map((o) => o.name);
    if (names.some((name) => !AI_NAME.test(name)))
      fail('ai', 'Name each returned value with lowercase letters, numbers and underscores, starting with a letter.');
    if (new Set(names).size !== names.length) fail('ai', 'Each returned value needs its own name.');
    if (ai.outputs.some((o) => o.type === 'choice' && o.options.length < 2))
      fail('ai', 'Give each choice at least two options.');

    if (ai.conditions.length === 0) fail('ai-conditions', 'Add at least one condition on a returned value.');
    for (const condition of ai.conditions) {
      const output = ai.outputs.find((o) => o.id === condition.outputId);
      if (!output) fail('ai-conditions', 'The AI no longer returns a value used here. Pick another one.');
      else if (!condition.value.trim()) fail('ai-conditions', 'Enter a value to compare with.');
      else if (output.type === 'score' && !(Number(condition.value) >= 0 && Number(condition.value) <= 100))
        fail('ai-conditions', 'A score is a number from 0 to 100.');
      else if (output.type === 'choice' && !output.options.includes(condition.value))
        fail('ai-conditions', `"${condition.value}" isn't one of the options for ${output.name}.`);
    }
  }

  const aiNames = ai?.outputs.map((o) => o.name);
  if (!actions.merge && actions.label === null && !actions.field && actions.note === null)
    fail('actions', 'Pick at least one action.');
  if (actions.label !== null && !actions.label.trim()) fail('actions', 'Pick the label to add.');
  if (actions.field) {
    if (!fieldExists(actions.field.id)) fail('actions', 'Pick the custom field to set.');
    if (!actions.field.value.trim()) fail('actions', 'Enter the value to set.');
    checkVariables('actions', actions.field.value, aiNames);
  }
  if (actions.note !== null) {
    if (!actions.note.trim()) fail('actions', 'Write the private note.');
    checkVariables('actions', actions.note, aiNames);
  }
  return errors;
}

export const isValid = (errors: RuleErrors) => Object.keys(errors).length === 0;

/**
 * True when a merge rule never looks at what the email says: it would merge every new email from a
 * customer into their latest matching ticket, and a merge can't be undone.
 */
export const mergesWithoutComparing = ({ actions, ai, conditions }: AutoMergeRule) =>
  actions.merge &&
  !ai &&
  !conditions.some((c) => c.kind === 'text' && (c.operator === 'equals' || c.operator === 'contains'));

/* --- Plain-language summary ------------------------------------------------ */

const joinList = (items: string[], word: 'or' | 'and') =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${word} ${items[items.length - 1]}`;
const plural = (n: number, unit: string) => `${n} ${n === 1 ? unit.replace(/s$/, '') : unit}`;

export const textFieldLabel = (field: TextField, customFields: readonly Named[]) =>
  field in TEXT_FIELD_LABEL
    ? TEXT_FIELD_LABEL[field as keyof typeof TEXT_FIELD_LABEL]
    : (customFields.find((f) => `field:${f.id}` === field)?.name ?? 'Deleted field');

function describeCondition(condition: RuleCondition, customFields: readonly Named[]): string {
  if (condition.kind === 'status')
    return `status is ${joinList(
      condition.statuses.map((s) =>
        s === 'resolved' ? `Resolved (last ${plural(condition.resolvedWithinDays, 'days')})` : STATUS_LABEL[s],
      ),
      'or',
    )}`;
  if (condition.kind === 'created') return `created in the last ${plural(condition.amount, condition.unit)}`;
  const label = textFieldLabel(condition.field, customFields);
  return `${label.charAt(0).toLowerCase()}${label.slice(1)} ${TEXT_OPERATOR_LABEL[condition.operator]}${
    needsValue(condition.operator) ? ` ${condition.value}` : ''
  }`;
}

/** e.g. "If status is Open or Bot and AI score is at least 80, merge and send a pointer email." */
export function describeRule({ conditions, ai, actions }: AutoMergeRule, customFields: readonly Named[]): string {
  const checks = [
    ...conditions.map((c) => describeCondition(c, customFields)),
    ...(ai?.conditions ?? []).map((c) => {
      const name = ai?.outputs.find((o) => o.id === c.outputId)?.name.replace(/_/g, ' ') ?? 'value';
      return `AI ${name} ${AI_OPERATOR_LABEL[c.operator]} ${c.value}`;
    }),
  ];
  const does = [
    actions.merge && 'merge',
    actions.merge && actions.pointerEmail && 'send a pointer email',
    actions.label !== null && `add the label ${actions.label}`,
    actions.field && `set ${customFields.find((f) => f.id === actions.field?.id)?.name ?? 'a field'}`,
    actions.note !== null && 'add a private note',
  ].filter((part): part is string => !!part);
  return `If ${checks.join(' and ')}, ${joinList(does, 'and')}.`;
}

/* --- Test on past tickets -------------------------------------------------- */

export interface PastTicket {
  number: string;
  subject: string;
  messages: string;
  status: RuleTicketStatus | 'closed' | 'merged' | 'internal';
  /** Ages are relative to when the new email arrived. */
  createdHoursAgo: number;
  lastActivityHoursAgo: number;
  resolvedDaysAgo?: number;
  labels?: string[];
  /** Custom field values by field id. */
  fields?: Record<string, string>;
  /** Sample AI answers by returned-value name. There is no AI in the prototype. */
  ai?: Record<string, string>;
}

export interface PastEmail {
  /** The number of the ticket this email opened. */
  number: string;
  inboxId: string;
  receivedDaysAgo: number;
  customer: string;
  sender: string;
  subject: string;
  body: string;
  /** Regulator tickets are agent only, and many customers can share a no-reply address. */
  neverChecked?: 'regulator' | 'no-reply';
  /** The customer's other tickets when the email arrived. */
  existing: PastTicket[];
}

export interface RuleTestResult {
  email: PastEmail;
  outcome: 'merged' | 'marked' | 'none';
  rule?: AutoMergeRule;
  ticket?: PastTicket;
}

const MAX_EXISTING_TICKETS = 10;
const isCheckable = (ticket: PastTicket) => ticket.status in STATUS_LABEL;

function fillVariables(text: string, email: PastEmail, ticket: PastTicket): string {
  const values: Record<string, string | undefined> = {
    'email.subject': email.subject,
    'email.body': email.body,
    'email.sender': email.sender,
    'ticket.number': ticket.number,
    'ticket.subject': ticket.subject,
    'ticket.customer_messages': ticket.messages,
    'ticket.status': ticket.status,
    'ticket.labels': ticket.labels?.join(', '),
    'contact.name': email.customer,
    'contact.email': email.sender,
  };
  return text.replace(VARIABLE, (_, token: string) => values[token] ?? '');
}

function textValue(field: TextField, email: PastEmail, ticket: PastTicket): string {
  switch (field) {
    case 'email.subject':
      return email.subject;
    case 'email.body':
      return email.body;
    case 'email.sender':
      return email.sender;
    case 'ticket.labels':
      return ticket.labels?.join(', ') ?? '';
    default:
      return ticket.fields?.[field.slice(6)] ?? '';
  }
}

function conditionHolds(condition: RuleCondition, email: PastEmail, ticket: PastTicket): boolean {
  if (condition.kind === 'status')
    return (
      condition.statuses.some((s) => s === ticket.status) &&
      (ticket.status !== 'resolved' || (ticket.resolvedDaysAgo ?? Infinity) <= condition.resolvedWithinDays)
    );
  if (condition.kind === 'created')
    return ticket.createdHoursAgo <= condition.amount * (condition.unit === 'days' ? 24 : 1);

  const actual = textValue(condition.field, email, ticket).trim().toLowerCase();
  if (condition.operator === 'blank') return actual === '';
  if (condition.operator === 'not-blank') return actual !== '';
  const expected = fillVariables(condition.value, email, ticket).trim().toLowerCase();
  // A variable can fill in as nothing, and every text "contains" nothing.
  if (expected === '') return false;
  if (condition.operator === 'contains') return actual.includes(expected);
  return condition.operator === 'equals' ? actual === expected : actual !== expected;
}

function aiConditionHolds(condition: AiCondition, ai: AiStep, ticket: PastTicket): boolean {
  const output = ai.outputs.find((o) => o.id === condition.outputId);
  const answer = output && ticket.ai?.[output.name];
  if (answer === undefined) return false; // no answer means no match
  if (condition.operator === 'at-least') return Number(answer) >= Number(condition.value);
  if (condition.operator === 'at-most') return Number(answer) <= Number(condition.value);
  return answer.toLowerCase() === condition.value.trim().toLowerCase();
}

/**
 * What `rules`, in this order, would have done to each past email. On/Off is ignored, so rules can
 * be tested before they are switched on. The first rule that matches wins; if it matches several of
 * the customer's tickets, the one with the latest activity does.
 */
export function testRules(rules: readonly AutoMergeRule[], emails: readonly PastEmail[]): RuleTestResult[] {
  return emails.map((email) => {
    if (email.neverChecked) return { email, outcome: 'none' };
    const tickets = email.existing
      .filter(isCheckable)
      .sort((a, b) => a.lastActivityHoursAgo - b.lastActivityHoursAgo)
      .slice(0, MAX_EXISTING_TICKETS);
    for (const rule of rules) {
      if (rule.inboxes !== 'all' && !rule.inboxes.includes(email.inboxId)) continue;
      const { ai } = rule;
      const ticket = tickets.find(
        (t) =>
          rule.conditions.every((c) => conditionHolds(c, email, t)) &&
          (!ai || ai.conditions.every((c) => aiConditionHolds(c, ai, t))),
      );
      if (ticket) return { email, rule, ticket, outcome: rule.actions.merge ? 'merged' : 'marked' };
    }
    return { email, outcome: 'none' };
  });
}

/** A rule to start from. Off, so it can be tested before it touches real tickets. */
export const newRule = (id: string): AutoMergeRule => ({
  id,
  name: '',
  enabled: false,
  inboxes: 'all',
  conditions: [
    { id: 'c1', kind: 'status', statuses: ['open', 'bot', 'waiting', 'follow-up'], resolvedWithinDays: 7 },
  ],
  ai: null,
  actions: { merge: true, pointerEmail: true, label: null, field: null, note: null },
});
