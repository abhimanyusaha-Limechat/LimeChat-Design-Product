import type { AutoMergeRule, Named, PastEmail, StatusCondition } from '../components/EmailSettings/autoMergeRules';
import { DEMO_CONVERSATION_FIELDS, DEMO_INBOXES, DEMO_TAGS, DEMO_TEAMS } from './settingsDemo';

/**
 * The account's two email features. LimeChat switches them on per account, so clients never see a
 * control for them. With both off, Settings → Email is hidden.
 */
export interface EmailFlags {
  intake: boolean;
  autoMerge: boolean;
}
export const EMAIL_FLAGS: EmailFlags = { intake: true, autoMerge: true };

/** The Email settings tabs an account has; the first is the default. */
export type EmailTab = 'intake' | 'auto-merge';
export const emailTabs = ({ intake, autoMerge }: EmailFlags): EmailTab[] => [
  ...(intake ? (['intake'] as const) : []),
  ...(autoMerge ? (['auto-merge'] as const) : []),
];

/** Oldest first, which is the default Inbox priority. */
export const EMAIL_INBOXES = DEMO_INBOXES.filter((inbox) => inbox.type === 'email');

export const DEMO_REGULATORS = ['finance-ombudsman.example', 'complaints@consumer-authority.example'];
export const REGULATOR_TEAMS = DEMO_TEAMS.map((team) => ({ value: team.id, label: team.name }));

/** Custom fields a rule can use. */
export const RULE_FIELDS: Named[] = DEMO_CONVERSATION_FIELDS.map(({ id, name }) => ({ id, name }));
export const RULE_LABELS = ['possible-duplicate', ...DEMO_TAGS.map((tag) => tag.name)];

const liveTicket: StatusCondition = {
  id: 'c1',
  kind: 'status',
  statuses: ['open', 'bot', 'waiting', 'follow-up', 'resolved'],
  resolvedWithinDays: 7,
};

const SAME_ISSUE_PROMPT = `Score from 0 to 100 how likely the new email and the existing ticket are about the same issue. Add these four parts:
- Same account number in both: 40 points. 0 if it is missing in either.
- Same type of request: 20 points.
- Similar subject and text: up to 25 points.
- Recent: up to 15 points, falling to 0 when the last activity was 7 days ago.

New email: {{email.subject}}, {{email.body}}, received {{email.received_time}}.
Existing ticket: {{ticket.subject}}, {{ticket.customer_messages}}, last activity {{ticket.last_activity}}.`;

export const DEMO_AUTO_MERGE_RULES: AutoMergeRule[] = [
  {
    id: 'rule-1',
    name: 'Ticket number in subject',
    enabled: true,
    inboxes: 'all',
    conditions: [liveTicket, { id: 'c2', kind: 'text', field: 'email.subject', operator: 'contains', value: '{{ticket.number}}' }],
    ai: null,
    actions: { merge: true, pointerEmail: true, label: null, field: null, note: null },
  },
  {
    id: 'rule-2',
    name: 'Same issue',
    enabled: true,
    inboxes: 'all',
    conditions: [liveTicket],
    ai: {
      prompt: SAME_ISSUE_PROMPT,
      outputs: [{ id: 'o1', name: 'score', type: 'score', options: [] }],
      conditions: [{ id: 'a1', outputId: 'o1', operator: 'at-least', value: '75' }],
    },
    actions: { merge: true, pointerEmail: true, label: null, field: null, note: null },
  },
  {
    id: 'rule-3',
    name: 'Possible duplicate',
    enabled: true,
    inboxes: 'all',
    conditions: [liveTicket],
    ai: {
      prompt: SAME_ISSUE_PROMPT,
      outputs: [{ id: 'o1', name: 'score', type: 'score', options: [] }],
      conditions: [{ id: 'a1', outputId: 'o1', operator: 'at-least', value: '50' }],
    },
    actions: {
      merge: false,
      pointerEmail: false,
      label: 'possible-duplicate',
      field: null,
      note: 'This may be a duplicate of #{{ticket.number}} (score {{ai.score}}).',
    },
  },
  {
    id: 'rule-4',
    name: 'Same order and issue',
    enabled: false,
    inboxes: EMAIL_INBOXES.slice(0, 2).map((inbox) => inbox.id),
    conditions: [
      { id: 'c1', kind: 'status', statuses: ['open', 'bot', 'waiting', 'follow-up'], resolvedWithinDays: 7 },
      { id: 'c2', kind: 'created', amount: 72, unit: 'hours' },
    ],
    ai: {
      prompt: `Compare the new email with the existing ticket.
- same_order: do both mention the same order ID?
- same_issue_type: are both about the same issue type (delivery, damaged item, wrong item, refund)?

New email: {{email.subject}}, {{email.body}}.
Existing ticket: {{ticket.subject}}, {{ticket.customer_messages}}.`,
      outputs: [
        { id: 'o1', name: 'same_order', type: 'yes-no', options: [] },
        { id: 'o2', name: 'same_issue_type', type: 'yes-no', options: [] },
      ],
      conditions: [
        { id: 'a1', outputId: 'o1', operator: 'equals', value: 'yes' },
        { id: 'a2', outputId: 'o2', operator: 'equals', value: 'yes' },
      ],
    },
    actions: { merge: true, pointerEmail: true, label: null, field: null, note: null },
  },
  {
    id: 'rule-5',
    name: 'Same policy number',
    enabled: false,
    offReason: 'Switched off: the custom field “Policy number” was deleted.',
    inboxes: 'all',
    conditions: [
      { id: 'c1', kind: 'status', statuses: ['open', 'bot', 'waiting', 'follow-up'], resolvedWithinDays: 7 },
      { id: 'c2', kind: 'text', field: 'field:policy-number', operator: 'not-blank', value: '' },
    ],
    ai: null,
    actions: { merge: false, pointerEmail: false, label: 'possible-duplicate', field: null, note: null },
  },
];

const [aurora, wildflower, northstar, summit] = EMAIL_INBOXES.map((inbox) => inbox.id);

/** Past emails the rules can be tested on, newest first. AI answers are fixed samples. */
export const DEMO_PAST_EMAILS: PastEmail[] = [
  {
    number: '100198', inboxId: northstar, receivedDaysAgo: 1, customer: 'Meera Krishnan', sender: 'meera.k@example.com',
    subject: 'Re: my complaint 100181', body: 'Sharing the bank statement you asked for.',
    existing: [
      { number: '100181', subject: 'EMI debited twice', messages: 'My EMI was debited twice this month.', status: 'waiting', createdHoursAgo: 50, lastActivityHoursAgo: 20, ai: { score: '64', same_order: 'no', same_issue_type: 'yes' } },
    ],
  },
  {
    number: '100195', inboxId: northstar, receivedDaysAgo: 2, customer: 'Arjun Pillai', sender: 'arjun.p@example.com',
    subject: 'Account 55120 still shows overdue', body: 'I paid on the 3rd but account 55120 still shows overdue.',
    existing: [
      { number: '100177', subject: 'Payment not reflected, account 55120', messages: 'I paid my dues and it is not showing.', status: 'open', createdHoursAgo: 30, lastActivityHoursAgo: 6, ai: { score: '92', same_order: 'no', same_issue_type: 'yes' } },
      { number: '100102', subject: 'Change of address', messages: 'Please update my address.', status: 'resolved', createdHoursAgo: 300, lastActivityHoursAgo: 120, resolvedDaysAgo: 5, ai: { score: '12' } },
    ],
  },
  {
    number: '100191', inboxId: aurora, receivedDaysAgo: 3, customer: 'Tara Bose', sender: 'tara.bose@example.com',
    subject: 'Order 48331 arrived broken', body: 'The bottle in order 48331 was broken.',
    existing: [
      { number: '100186', subject: 'Damaged item in order 48331', messages: 'My order came damaged.', status: 'bot', createdHoursAgo: 5, lastActivityHoursAgo: 2, ai: { score: '78', same_order: 'yes', same_issue_type: 'yes' } },
    ],
  },
  {
    number: '100188', inboxId: wildflower, receivedDaysAgo: 5, customer: 'Nikhil Shah', sender: 'nikhil.s@example.com',
    subject: 'Refund?', body: 'When will I get my money back?',
    existing: [
      { number: '100170', subject: 'Return picked up', messages: 'The courier picked up my return.', status: 'open', createdHoursAgo: 80, lastActivityHoursAgo: 40, ai: { score: '58', same_order: 'no', same_issue_type: 'yes' } },
    ],
  },
  {
    number: '100184', inboxId: northstar, receivedDaysAgo: 6, customer: 'Farah Khan', sender: 'officer@finance-ombudsman.example',
    subject: 'Complaint reference 7781', body: 'Please respond to the attached complaint.', neverChecked: 'regulator',
    existing: [
      { number: '100169', subject: 'Loan closure letter', messages: 'I need my closure letter.', status: 'open', createdHoursAgo: 90, lastActivityHoursAgo: 30, ai: { score: '81' } },
    ],
  },
  {
    number: '100176', inboxId: aurora, receivedDaysAgo: 9, customer: 'Rohit Das', sender: 'rohit.das@example.com',
    subject: 'Do you ship to Goa?', body: 'Planning a gift, do you ship to Goa?',
    existing: [
      { number: '100160', subject: 'Wrong shade received', messages: 'I received the wrong shade.', status: 'open', createdHoursAgo: 60, lastActivityHoursAgo: 22, ai: { score: '18', same_order: 'no', same_issue_type: 'no' } },
    ],
  },
  {
    number: '100168', inboxId: summit, receivedDaysAgo: 12, customer: 'Leela Menon', sender: 'leela.m@example.com',
    subject: 'Bike delivery date', body: 'Any update on the delivery date of my bike?',
    existing: [
      { number: '100149', subject: 'When will my bike arrive?', messages: 'Please share the delivery date.', status: 'resolved', createdHoursAgo: 260, lastActivityHoursAgo: 200, resolvedDaysAgo: 9, ai: { score: '76', same_order: 'yes', same_issue_type: 'yes' } },
    ],
  },
  {
    number: '100155', inboxId: wildflower, receivedDaysAgo: 16, customer: 'Marketplace', sender: 'no-reply@marketplace.example',
    subject: 'New customer question', body: 'A customer asked about a listing.', neverChecked: 'no-reply',
    existing: [
      { number: '100151', subject: 'New customer question', messages: 'A customer asked about a listing.', status: 'open', createdHoursAgo: 12, lastActivityHoursAgo: 12, ai: { score: '88' } },
    ],
  },
  {
    number: '100143', inboxId: northstar, receivedDaysAgo: 20, customer: 'Sahil Arora', sender: 'sahil.a@example.com',
    subject: 'Statement for account 60417', body: 'Please send the statement for account 60417.',
    existing: [
      { number: '100139', subject: 'Need account statement', messages: 'Send me the statement for 60417.', status: 'follow-up', createdHoursAgo: 28, lastActivityHoursAgo: 9, ai: { score: '95', same_order: 'no', same_issue_type: 'yes' } },
    ],
  },
  {
    number: '100131', inboxId: aurora, receivedDaysAgo: 26, customer: 'Divya Rao', sender: 'divya.rao@example.com',
    subject: 'Order 47702 missing an item', body: 'One item is missing from order 47702.',
    existing: [
      { number: '100127', subject: 'Order 47702 incomplete', messages: 'My order is missing the serum.', status: 'open', createdHoursAgo: 40, lastActivityHoursAgo: 25, ai: { score: '71', same_order: 'yes', same_issue_type: 'yes' } },
    ],
  },
];
