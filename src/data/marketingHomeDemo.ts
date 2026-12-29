/** Demo numbers and the maths for Marketing → Home. There is no backend. */
import { DEMO_SCHEDULED_BROADCASTS } from './broadcastDemo';

/** Demo value: the real product has no billing source for this yet. */
export const MONTHLY_PLAN_FEE = 25_000;
const DAYS_PER_MONTH = 30;
/** Fewer days than this and a month-end projection is mostly noise. */
const MIN_DAYS_TO_PROJECT = 7;

export const planFee = (days: number) => (MONTHLY_PLAN_FEE * days) / DAYS_PER_MONTH;

/** Sales for every rupee spent; null when nothing was spent. */
export const returnPerRupee = (revenue: number, spend: number) => (spend > 0 ? revenue / spend : null);

/** Month-end figure at the current pace; null when it is too early to say. */
export const projectMonth = (toDate: number, daysElapsed: number) =>
  daysElapsed < MIN_DAYS_TO_PROJECT ? null : (toDate / daysElapsed) * DAYS_PER_MONTH;

/** How many whole days the wallet lasts; null when nothing is being spent. */
export const daysOfBalance = (balance: number, dailyCharges: number) =>
  dailyCharges > 0 ? Math.floor(balance / dailyCharges) : null;

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const rupees = (n: number) => RUPEES.format(n);
/** ₹9.6L for a lakh and up; full figures below that. */
export const shortRupees = (n: number) => (n >= 100_000 ? `₹${(n / 100_000).toFixed(1)}L` : rupees(n));
/** ₹9.9, for "in sales per ₹1". */
export const ratio = (n: number) => `₹${n.toFixed(1)}`;

export interface Source {
  name: 'Broadcasts' | 'Flows';
  cost: number;
  revenue: number;
  previousRevenue: number;
  top: { name: string; revenue: number }[];
}

export interface Week {
  label: string;
  days: number;
  revenue: number;
  charges: number;
  projected?: boolean;
}

export interface Period {
  id: 'month' | 'last' | 'quarter';
  label: string;
  days: number;
  /** What the previous figures cover, for "up 12% on …". */
  comparedWith: string;
  charges: { category: string; amount: number }[];
  sources: Source[];
  orders: number;
  influenced: number;
  weeks: Week[];
}

const charges = (marketing: number, utility: number, authentication: number) => [
  { category: 'Marketing', amount: marketing },
  { category: 'Utility', amount: utility },
  { category: 'Authentication', amount: authentication },
  { category: 'Service', amount: 0 },
];

const source = (name: Source['name'], cost: number, revenue: number, previousRevenue: number, names: string[]): Source => ({
  name,
  cost,
  revenue,
  previousRevenue,
  // The top three of each, as fixed shares of its total.
  top: names.map((top, i) => ({ name: top, revenue: Math.round(revenue * [0.34, 0.22, 0.14][i]) })),
});

const BROADCAST_TOP = ['Diwali Mega Sale Blast', 'Weekend Flash Sale', 'VIP Early Access'];
const FLOW_TOP = ['Abandoned Cart Recovery', 'Back in Stock Alert', 'New Customer Onboarding'];

const week = (label: string, days: number, revenue: number, spent: number, projected?: boolean): Week => ({
  label,
  days,
  revenue,
  charges: spent,
  projected,
});

export const PERIODS: Period[] = [
  {
    id: 'month',
    label: 'This month',
    days: 20,
    comparedWith: 'the same days last month',
    charges: charges(40_100, 6_900, 1_200),
    sources: [
      source('Broadcasts', 35_400, 362_000, 351_000, BROADCAST_TOP),
      source('Flows', 12_800, 278_000, 220_000, FLOW_TOP),
    ],
    orders: 412,
    influenced: 310_000,
    weeks: [
      week('1–7', 7, 205_000, 16_100),
      week('8–14', 7, 231_000, 17_900),
      week('15–20', 6, 204_000, 14_200),
      week('21–27', 7, 224_000, 16_870, true),
      week('28–30', 3, 96_000, 7_230, true),
    ],
  },
  {
    id: 'last',
    label: 'Last month',
    days: 30,
    comparedWith: 'the month before',
    charges: charges(55_400, 9_300, 1_600),
    sources: [
      source('Broadcasts', 49_100, 512_000, 548_000, BROADCAST_TOP),
      source('Flows', 17_200, 368_000, 357_000, FLOW_TOP),
    ],
    orders: 566,
    influenced: 402_000,
    weeks: [
      week('1–7', 7, 196_000, 15_200),
      week('8–14', 7, 214_000, 16_400),
      week('15–21', 7, 201_000, 15_300),
      week('22–30', 9, 269_000, 19_400),
    ],
  },
  {
    id: 'quarter',
    label: 'Last 90 days',
    days: 90,
    comparedWith: 'the 90 days before',
    charges: charges(159_600, 26_900, 4_500),
    sources: [
      source('Broadcasts', 141_300, 1_420_000, 1_310_000, BROADCAST_TOP),
      source('Flows', 49_700, 990_000, 740_000, FLOW_TOP),
    ],
    orders: 1_548,
    influenced: 1_130_000,
    weeks: [
      week('Month 1', 30, 730_000, 60_500),
      week('Month 2', 30, 800_000, 64_200),
      week('Month 3', 30, 880_000, 66_300),
    ],
  },
];

export function totalsOf(period: Period) {
  const messageCharges = period.charges.reduce((sum, c) => sum + c.amount, 0);
  const fee = planFee(period.days);
  const revenue = period.sources.reduce((sum, s) => sum + s.revenue, 0);
  const previousRevenue = period.sources.reduce((sum, s) => sum + s.previousRevenue, 0);
  const gain = (s: Source) => s.revenue - s.previousRevenue;
  const change = previousRevenue > 0 ? Math.round(((revenue - previousRevenue) / previousRevenue) * 100) : null;
  return {
    messageCharges,
    fee,
    spend: messageCharges + fee,
    revenue,
    change,
    /** The source that moved revenue most in the direction it went. */
    mover: [...period.sources].sort((a, b) => (revenue >= previousRevenue ? gain(b) - gain(a) : gain(a) - gain(b)))[0].name,
  };
}

export interface Suggestion {
  id: string;
  title: string;
  revenueLow: number;
  revenueHigh: number;
  cost: number;
  how: string;
  /** The rail item its button opens. */
  opens: 'automation-flows' | 'segments' | 'broadcast';
  button: string;
}

export const SUGGESTIONS: Suggestion[] = [
  {
    id: 'abandoned-cart',
    title: 'Turn on your abandoned-cart flow',
    revenueLow: 60_000,
    revenueHigh: 110_000,
    cost: 4_200,
    how: 'About 1,900 carts were left last month. Similar flows win back 3–6% of them.',
    opens: 'automation-flows',
    button: 'Open flows',
  },
  {
    id: 'win-back',
    title: 'Message customers not contacted in 30 days',
    revenueLow: 40_000,
    revenueHigh: 75_000,
    cost: 7_800,
    how: '8,600 customers fit. Your past broadcasts earned ₹5–9 per person reached.',
    opens: 'segments',
    button: 'Build segment',
  },
  {
    id: 'repeat-best',
    title: 'Send your best broadcast to a new segment',
    revenueLow: 25_000,
    revenueHigh: 50_000,
    cost: 3_900,
    how: '“Diwali Mega Sale Blast” has not reached your repeat buyers, about 4,100 people.',
    opens: 'broadcast',
    button: 'Open broadcasts',
  },
];

export const HEALTH = {
  balance: 15_000,
  failedPercent: 2.1,
  nextBroadcast: DEMO_SCHEDULED_BROADCASTS[2],
};
