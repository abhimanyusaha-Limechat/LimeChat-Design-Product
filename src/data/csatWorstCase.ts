/**
 * Worst-case CSAT variants for stress testing the list and the variant page: every value is one a
 * real account could produce. The backend sets no limit on a variant's name, a custom field's name
 * or an option, so those are long but believable. Dev only: the "worst case" screen state.
 */
import type { CsatConfig } from '../components/CsatConfigs/csatConfigs';
import { defaultLabels, type CsatField, type CsatVariant } from '../components/InboxSettings/csatVariants';
import { demoConfig } from './csatConfigsDemo';

export const WORST_CSAT_FIELDS: CsatField[] = [
  {
    id: 'w-language',
    name: 'Preferred language for follow-up communication (as told by the customer)',
    options: [
      { id: 'o1', label: 'Hindi' },
      { id: 'o2', label: 'Hindi, delayed prepaid orders from Tier-2 cities in the north and east' },
      { id: 'o3', label: 'اردو' },
      ...Array.from({ length: 40 }, (_, i) => ({ id: `n${i + 1}`, label: `Regional dialect ${i + 1}` })),
    ],
  },
];

const base: CsatVariant = {
  id: 'w-base',
  name: '',
  on: false,
  fieldId: 'w-language',
  optionId: 'o1',
  scale: '5',
  message: '{{contact_name}}, please rate {{agent_name}}',
  reminderMessage: 'Your rating is still waiting',
  feedbackPrompt: 'Tell us more',
  thankYou: 'Thank you',
  labels: defaultLabels('5'),
};

const row = (id: string, name: string, patch: Partial<CsatVariant> = {}): CsatVariant => ({ ...base, id, name, ...patch });

const fill = (text: string, length: number) => text.repeat(Math.ceil(length / text.length)).slice(0, length);
const full = defaultLabels('5');
for (const [rating, label] of Object.entries(full.ratings)) {
  label.title = fill(`${rating} बहुत संतुष्ट ग्राहक `, 24);
  label.description = fill('Very satisfied with how quickly the order was sorted out. ', 72);
}

export const WORST_CSAT_VARIANTS: CsatVariant[] = [
  row('w1', 'Premium loyalty members, delayed delivery follow-up for North and East India (Hindi, evening shift)', { on: true }),
  row('w2', 'hindi_prepaid_orders_tier2_cities_escalated_support_2026_v3_final_copy_do_not_delete', { on: true, optionId: 'o2' }),
  row('w3', 'اردو بولنے والے صارفین', { on: true, optionId: 'o3' }),
  row('w4', 'A', { optionId: 'o1' }),
  row('w5', '👩🏽‍💻🎉 VIP', { optionId: 'gone' }),
  row('w6', '<b>Tamil</b> &amp; Telugu', { scale: '3', labels: defaultLabels('3') }),
  row('w7', 'Everything at its limit', { message: fill('कृपया अपना अनुभव बताएं। ', 1022), labels: full }),
  ...Array.from({ length: 33 }, (_, i) => row(`w${i + 8}`, `Regional dialect ${i + 1}`, { optionId: `n${i + 1}` })),
];

/**
 * Worst-case CSAT configurations, and the extra inboxes, agents and bots they are assigned to.
 * Names have no limit in the form, so they are long but believable.
 */
export const WORST_CSAT_INBOXES = [
  { id: 'w-i1', name: 'Northwind Industries Holdings, returns and warranty claims (WhatsApp)', detail: '+91 98765 43210' },
  { id: 'w-i2', name: 'support.escalations.tier2@northwind-industries-holdings.example.com', detail: 'Email' },
];

export const WORST_CSAT_AGENTS = [
  { id: 'w-a1', name: 'Venkatanarasimharajuvaripeta Subrahmanyam Chandrasekhar-Balasubramanian', detail: 'v.s.chandrasekhar@example.com' },
  { id: 'w-a2', name: 'Priya Sharma', detail: 'priya.sharma@northwind-industries-holdings.example.com' },
  { id: 'w-a3', name: 'Priya Sharma', detail: 'priya.sharma.2@northwind-industries-holdings.example.com' },
  { id: 'w-a4', name: 'Jo', detail: 'jo@example.com' },
  ...Array.from({ length: 200 }, (_, i) => ({ id: `w-n${i}`, name: `Seasonal support agent ${i + 1}`, detail: `seasonal${i + 1}@example.com` })),
];

export const WORST_CSAT_BOTS = ['Festive season order tracking, returns and COD confirmation assistant (Hindi and English)'];

const config = (id: string, name: string, type: CsatConfig['type'], targets: string[], description = '') =>
  demoConfig({ id, name, type, targets, description });

export const WORST_CSAT_CONFIGS: CsatConfig[] = [
  config('w-c1', 'Prepaid order recovery follow-up for North and East India (Hindi, evening shift), Q4 festive season 2026', 'inbox', ['w-i1', 'w-i2'], 'Recover abandoned cash-on-delivery orders. '.repeat(4)),
  config('w-c2', 'order_followup_tier2_cities_hindi_escalated_support_2026_v3_final_copy_do_not_delete', 'agent', ['w-a1', 'w-a2', 'w-a3']),
  config('w-c3', 'اردو بولنے والے صارفین', 'bot', WORST_CSAT_BOTS),
  config('w-c4', 'A', 'inbox', []),
  config('w-c5', '👩🏽‍💻🎉 Seasonal', 'agent', WORST_CSAT_AGENTS.slice(4).map((a) => a.id)),
  // One of its two agents has since been deleted.
  config('w-c6', '<b>Tamil</b> &amp; Telugu', 'agent', ['w-a4', 'deleted-agent']),
  ...Array.from({ length: 40 }, (_, i) => config(`w-c${i + 7}`, `Regional dialect ${i + 1}`, 'inbox', [])),
];
