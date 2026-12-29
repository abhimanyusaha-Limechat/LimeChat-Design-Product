/**
 * Worst-case CSAT variants for stress testing the list and the variant page: every value is one a
 * real account could produce. The backend sets no limit on a variant's name, a custom field's name
 * or an option, so those are long but believable. Dev only: the "worst case" screen state.
 */
import { defaultLabels, type CsatField, type CsatVariant } from '../components/InboxSettings/csatVariants';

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
