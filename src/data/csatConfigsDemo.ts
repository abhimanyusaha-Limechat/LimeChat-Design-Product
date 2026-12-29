import { demoCsatVariants } from './csatDemo';
import { DEFAULT_REMINDER, DEFAULT_SENDING, emptySurvey, type BotSurvey, type CsatConfig, type Survey } from '../components/CsatConfigs/csatConfigs';
import { builtInContent } from '../components/InboxSettings/csatVariants';
import { DEMO_INBOXES, INBOX_NAMES } from './settingsDemo';

const survey = (scale: Survey['scale'], message: string): Survey => {
  const { labels, ...text } = builtInContent(scale);
  return { ...emptySurvey(), ...text, message, scale, labels: { ...emptySurvey().labels, [scale]: labels } };
};

export const DEMO_BOT_SURVEY: BotSurvey = {
  flows: {
    showProducts: false,
    faq: true,
    gptProductSearch: true,
    myCaptain: false,
    voucher: true,
    cancelOrder: true,
    trackOrder: true,
    gptQna: true,
    returnOrder: false,
    addressChange: false,
    returnRefund: true,
    checkout: true,
    gptAgenticQna: false,
    exchangeOrder: false,
  },
  ratingScale: '5',
  csatDelay: { hours: 0, minutes: 0, seconds: 15 },
  reminderDelay: { hours: 0, minutes: 0, seconds: 20 },
};

/** A configuration with everything a demo one doesn't care about filled in. */
export const demoConfig = (fields: Pick<CsatConfig, 'id' | 'name' | 'type' | 'targets'> & Partial<CsatConfig>): CsatConfig => ({
  description: '',
  survey: emptySurvey(),
  sending: DEFAULT_SENDING,
  reminder: DEFAULT_REMINDER,
  variants: [],
  bot: DEMO_BOT_SURVEY,
  ...fields,
});

// The first inbox is left unassigned: it shows the CSAT tab and its variants as they are on their own.
export const DEMO_CSAT_CONFIGS: CsatConfig[] = [
  demoConfig({
    id: 'order-inboxes',
    name: 'Order follow-up',
    description: 'For order and delivery conversations.',
    type: 'inbox',
    targets: [DEMO_INBOXES[1].id, DEMO_INBOXES[4].id],
    survey: survey('5', 'How was your order support, {{contact_name}}?'),
    // A new inbox's variants, reused: they read the same whatever survey they replace.
    variants: demoCsatVariants(INBOX_NAMES[0]).slice(0, 1),
  }),
  demoConfig({
    id: 'senior-agents',
    name: 'Senior support agents',
    description: 'For agents who take escalations.',
    type: 'agent',
    targets: ['c2', 'c3'],
    survey: survey('3', '{{contact_name}}, how did {{agent_name}} do?'),
  }),
  demoConfig({
    id: 'order-bots',
    name: 'Order bots',
    description: 'After a bot tracks an order or handles a return.',
    type: 'bot',
    targets: ['Order Tracking Assistant', 'Returns & Refunds Assistant'],
    bot: { ...DEMO_BOT_SURVEY, ratingScale: '3', flows: { ...DEMO_BOT_SURVEY.flows, faq: false } },
  }),
  demoConfig({
    id: 'festive-inboxes',
    name: 'Festive season orders',
    description: 'Asks about speed during the festive rush.',
    type: 'inbox',
    targets: [DEMO_INBOXES[2].id, DEMO_INBOXES[3].id],
    survey: survey('5', '{{contact_name}}, did we help you quickly enough?'),
  }),
  demoConfig({
    id: 'booking-inboxes',
    name: 'Bookings and reservations',
    description: 'For booking, rescheduling and cancellation chats.',
    type: 'inbox',
    targets: [DEMO_INBOXES[6].id],
    survey: survey('3', 'How was your booking experience?'),
  }),
  demoConfig({
    id: 'billing-agents',
    name: 'Billing specialists',
    description: 'A quick yes or no after refund and invoice chats.',
    type: 'agent',
    targets: ['c1', 'c6', 'c8'],
    survey: survey('2', 'Did {{agent_name}} solve your billing question?'),
  }),
  demoConfig({
    id: 'new-agents',
    name: 'New joiners',
    description: 'Feedback for agents in their first month.',
    type: 'agent',
    targets: ['c4', 'c5'],
    survey: survey('5', '{{contact_name}}, how was your chat with {{agent_name}}?'),
  }),
  demoConfig({
    id: 'sales-bots',
    name: 'Sales and lead bots',
    description: 'After a product suggestion or a qualified lead.',
    type: 'bot',
    targets: ['Sales Bot', 'Lead Qualifier'],
  }),
  demoConfig({
    id: 'booking-bot',
    name: 'Appointment bot',
    type: 'bot',
    targets: ['Appointment Scheduler'],
    bot: { ...DEMO_BOT_SURVEY, ratingScale: '3' },
  }),
];
