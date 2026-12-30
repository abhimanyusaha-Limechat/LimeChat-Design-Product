/** Demo numbers and the maths for Marketing → Home. There is no backend. */
import newBalance from '../assets/products/new-balance-990v6.webp';
import puma from '../assets/products/puma-rsx-efekt.webp';
import { toTimestamp } from '../components/DataTable/sort';
import { DEMO_SCHEDULED_BROADCASTS } from './broadcastDemo';

/** Demo value: the real product has no billing source for this yet. */
export const MONTHLY_PLAN_FEE = 25_000;
const DAYS_PER_MONTH = 30;

export const planFee = (days: number) => (MONTHLY_PLAN_FEE * days) / DAYS_PER_MONTH;

/** Sales for every rupee spent; null when nothing was spent. */
export const returnPerRupee = (revenue: number, spend: number) => (spend > 0 ? revenue / spend : null);


/** How many whole days the wallet lasts; null when nothing is being spent. */
export const daysOfBalance = (balance: number, dailyCharges: number) =>
  dailyCharges > 0 ? Math.floor(balance / dailyCharges) : null;

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const rupees = (n: number) => RUPEES.format(n);
/** ₹60k. en-US because en-IN writes thousands as "T". */
const SHORT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
export const shortRupees = (n: number) => `₹${SHORT.format(n).replace('K', 'k')}`;
/** ₹9.9, for "in sales per ₹1". */
export const ratio = (n: number) => `₹${n.toFixed(1)}`;

interface Campaign {
  name: string;
  revenue: number;
  cost: number;
}

export interface Source {
  name: 'Broadcasts' | 'Flows';
  cost: number;
  revenue: number;
  previousRevenue: number;
  top: Campaign[];
  /** The three that sold least, the weakest last. */
  low: Campaign[];
}

interface Amounts {
  revenue: number;
  charges: number;
  orders: number;
}

export interface Week extends Amounts {
  label: string;
  days: number;
  projected?: boolean;
  /** The same days of the period before. */
  previous: Amounts;
}

export interface Period {
  id: 'month' | 'last' | 'quarter' | 'custom';
  label: string;
  /** Names the period in the page title. */
  title: string;
  days: number;
  /** What the previous figures cover, for "up 12% on …". */
  comparedWith: string;
  /** Message charges by kind, with what each cost in the stretch compared against. */
  charges: { category: string; amount: number; previous: number }[];
  sources: Source[];
  orders: number;
  influenced: number;
  weeks: Week[];
  /** First and last day, for a custom range. The fixed periods work theirs out from today. */
  dates?: [Date, Date];
}

type Kinds = [marketing: number, utility: number, authentication: number];
/** `before` adds up to what the weeks' `previous.charges` do. */
const charges = (now: Kinds, before: Kinds) => [
  ...['Marketing', 'Utility', 'Authentication'].map((category, i) => ({ category, amount: now[i], previous: before[i] })),
  { category: 'Service', amount: 0, previous: 0 },
];

/** Named campaigns as fixed shares of their source's sales and message cost. */
const campaigns = (names: string[], revenue: number, cost: number, shares: [revenue: number, cost: number][]) =>
  names.map((name, i) => ({ name, revenue: Math.round(revenue * shares[i][0]), cost: Math.round(cost * shares[i][1]) }));

const source = (name: Source['name'], cost: number, revenue: number, previousRevenue: number, top: string[], low: string[]): Source => ({
  name,
  cost,
  revenue,
  previousRevenue,
  top: campaigns(top, revenue, cost, [[0.34, 0.27], [0.22, 0.24], [0.14, 0.12]]),
  low: campaigns(low, revenue, cost, [[0.06, 0.09], [0.04, 0.08], [0.025, 0.07]]),
});

const BROADCAST_TOP = ['Diwali Mega Sale Blast', 'Weekend Flash Sale', 'VIP Early Access'];
const FLOW_TOP = ['Abandoned Cart Recovery', 'Back in Stock Alert', 'New Customer Onboarding'];
const BROADCAST_LOW = ['Loyalty Points Reminder', 'Monthly Newsletter', 'Store Timings Update'];
const FLOW_LOW = ['Post-purchase Feedback', 'Birthday Greeting', 'Order Review Request'];

type Triple = [revenue: number, charges: number, orders: number];
const amounts = ([revenue, spent, orders]: Triple): Amounts => ({ revenue, charges: spent, orders });
const week = (label: string, days: number, current: Triple, previous: Triple, projected?: boolean): Week => ({
  label,
  days,
  ...amounts(current),
  previous: amounts(previous),
  projected,
});

export const PERIODS: Period[] = [
  {
    id: 'month',
    label: 'This month',
    title: 'this month so far',
    days: 20,
    comparedWith: 'the same days last month',
    charges: charges([40_100, 6_900, 1_200], [36_400, 7_100, 1_100]),
    sources: [
      source('Broadcasts', 35_400, 362_000, 351_000, BROADCAST_TOP, BROADCAST_LOW),
      source('Flows', 12_800, 278_000, 220_000, FLOW_TOP, FLOW_LOW),
    ],
    orders: 412,
    influenced: 310_000,
    weeks: [
      week('1–7', 7, [205_000, 16_100, 132], [196_000, 15_200, 126]),
      week('8–14', 7, [231_000, 17_900, 149], [214_000, 16_400, 138]),
      week('15–20', 6, [204_000, 14_200, 131], [161_000, 13_000, 104]),
      week('21–27', 7, [224_000, 16_870, 144], [219_000, 15_200, 141], true),
      week('28–30', 3, [96_000, 7_230, 62], [90_000, 6_500, 57], true),
    ],
  },
  {
    id: 'last',
    label: 'Last month',
    title: 'last month',
    days: 30,
    comparedWith: 'the month before',
    charges: charges([55_400, 9_300, 1_600], [61_000, 9_600, 1_600]),
    sources: [
      source('Broadcasts', 49_100, 512_000, 548_000, BROADCAST_TOP, BROADCAST_LOW),
      source('Flows', 17_200, 368_000, 357_000, FLOW_TOP, FLOW_LOW),
    ],
    orders: 566,
    influenced: 402_000,
    weeks: [
      week('1–7', 7, [196_000, 15_200, 126], [212_000, 16_900, 137]),
      week('8–14', 7, [214_000, 16_400, 138], [221_000, 17_400, 142]),
      week('15–21', 7, [201_000, 15_300, 130], [214_000, 17_000, 138]),
      week('22–30', 9, [269_000, 19_400, 172], [258_000, 20_900, 166]),
    ],
  },
  {
    id: 'quarter',
    label: 'Last 90 days',
    title: 'last 90 days',
    days: 90,
    comparedWith: 'the 90 days before',
    charges: charges([159_600, 26_900, 4_500], [149_800, 25_600, 4_200]),
    sources: [
      source('Broadcasts', 141_300, 1_420_000, 1_310_000, BROADCAST_TOP, BROADCAST_LOW),
      source('Flows', 49_700, 990_000, 740_000, FLOW_TOP, FLOW_LOW),
    ],
    orders: 1_548,
    influenced: 1_130_000,
    weeks: [
      week('Month 1', 30, [730_000, 60_500, 466], [650_000, 58_300, 419]),
      week('Month 2', 30, [800_000, 64_200, 516], [690_000, 60_100, 445]),
      week('Month 3', 30, [880_000, 66_300, 566], [710_000, 61_200, 458]),
    ],
  },
];

/** Percentage change, rounded; null when there is nothing to compare with. */
export const changeOf = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

export function totalsOf(period: Period) {
  const messageCharges = period.charges.reduce((sum, c) => sum + c.amount, 0);
  const fee = planFee(period.days);
  const revenue = period.sources.reduce((sum, s) => sum + s.revenue, 0);
  const previousRevenue = period.sources.reduce((sum, s) => sum + s.previousRevenue, 0);
  const gain = (s: Source) => s.revenue - s.previousRevenue;
  const change = changeOf(revenue, previousRevenue);
  /** The same stretch of the earlier period, so projected days are left out. */
  const before = (key: keyof Amounts) => period.weeks.filter((w) => !w.projected).reduce((sum, w) => sum + w.previous[key], 0);
  const spend = messageCharges + fee;
  const previousSpend = before('charges') > 0 ? before('charges') + fee : null;
  return {
    messageCharges,
    fee,
    spend,
    previousSpend,
    revenue,
    change,
    spendChange: previousSpend === null ? null : changeOf(spend, previousSpend),
    /** Sales per rupee against the same stretch before. */
    returnChange: previousSpend === null ? null : changeOf(revenue / spend, previousRevenue / previousSpend),
    ordersChange: changeOf(period.orders, before('orders')),
    /** The source that moved revenue most in the direction it went. */
    mover: [...period.sources].sort((a, b) => (revenue >= previousRevenue ? gain(b) - gain(a) : gain(a) - gain(b)))[0].name,
  };
}

export interface Figures {
  revenue: number;
  spend: number;
  orders: number;
}

export interface Day {
  current: Figures;
  previous: Figures;
  projected: boolean;
}

/** Demo shape of a week, and a wobble so that no two weeks look alike. */
const WEEKDAY = [0.86, 0.94, 0.9, 1.02, 1.12, 1.24, 0.92];
const WOBBLE = [1, 1.09, 0.93, 1.05, 0.94];

/** Splits a stretch's total into days that add back up to it. A projection keeps the weekly shape only. */
function spread(total: number, days: number, start: number, shift: number, projected: boolean) {
  const weights = Array.from({ length: days }, (_, i) => WEEKDAY[(start + i) % 7] * (projected ? 1 : WOBBLE[(start + shift + i) % 5]));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (total * w) / sum);
}

/** The period day by day. Simulated: only the totals of each stretch are set, in `weeks`. */
export function dailyOf(period: Period): Day[] {
  let start = 0;
  return period.weeks.flatMap(({ days, projected = false, previous, ...current }) => {
    const figures = (of: Amounts, shift: number, isProjected: boolean) => {
      const revenue = spread(of.revenue, days, start, shift, isProjected);
      // Messages go out the day before most of their sales come in.
      const spent = spread(of.charges, days, start + 1, shift, isProjected);
      const orders = spread(of.orders, days, start, shift, isProjected);
      return revenue.map((r, i): Figures => ({ revenue: r, spend: spent[i] + planFee(1), orders: orders[i] }));
    };
    const now = figures(current, 0, projected);
    const before = figures(previous, 2, false);
    start += days;
    return now.map((c, i) => ({ current: c, previous: before[i], projected }));
  });
}

/** Everything a source sold, its top three first and the rest as one line, so they add up. */
export function campaignsOf(source: Source) {
  const rest = (key: 'revenue' | 'cost') => source.top.reduce((left, t) => left - t[key], source[key]);
  return [
    ...source.top,
    { name: `Other ${source.name.toLowerCase()}`, revenue: rest('revenue'), cost: rest('cost') },
  ].map((c) => ({ ...c, source: source.name }));
}

/** The same spend by what it paid for: each source's messages, then the plan fee they share. */
export function spendBySource(period: Period) {
  return [
    ...period.sources.map((s) => ({ label: `${s.name === 'Flows' ? 'Flow' : 'Broadcast'} messages`, amount: s.cost, source: s.name })),
    { label: `Plan fee (${period.days} days)`, amount: planFee(period.days), source: null },
  ];
}

/** What the money was spent on, largest first. `previous` is null when there is no earlier stretch. */
export function spendRows(period: Period) {
  const comparable = totalsOf(period).previousSpend !== null;
  const fee = planFee(period.days);
  return [
    { label: `Plan fee (${period.days} days)`, amount: fee, previous: comparable ? fee : null },
    ...period.charges.map((c) => ({ label: `${c.category} messages`, amount: c.amount, previous: comparable ? c.previous : null })),
  ]
    .filter((r) => r.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

export interface Suggestion {
  id: string;
  title: string;
  revenueLow: number;
  revenueHigh: number;
  cost: number;
  how: string;
  /** A first draft of the message it would send. */
  message: string;
  image?: { src: string; alt: string };
  /** The rail item its button opens. */
  opens: 'automation-flows' | 'segments' | 'broadcast';
  button: string;
}

export const SUGGESTIONS: Suggestion[] = [
  {
    id: 'abandoned-cart',
    title: 'Add a second reminder to your abandoned-cart flow',
    // 1,900 × 2–3% × ₹1,550, rounded.
    revenueLow: 60_000,
    revenueHigh: 90_000,
    cost: 1_700,
    how: 'About 1,900 carts were left last month. A second reminder usually wins back another 2–3% of them, at your average order of about ₹1,550.',
    message: 'Hi Priya, your *New Balance 990v6* is still in your cart. Your size is in stock today.\n\nFinish your order and we will ship it tomorrow.',
    image: { src: newBalance, alt: 'New Balance 990v6' },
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
    message: 'Hi Rahul, it has been a while. Here is *10% off* your next pair, valid until Sunday.\n\nReply STOP to opt out.',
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
    message: 'Hi Ananya, our biggest sale is open. *Up to 50% off* running shoes this weekend, and you get in first.\n\nReply STOP to opt out.',
    image: { src: puma, alt: 'Puma RS-X Efekt' },
    opens: 'broadcast',
    button: 'Open broadcasts',
  },
];

const thisMonth = PERIODS[0];

export const HEALTH = {
  balance: 15_000,
  /** The current pace, whichever period the page shows: the wallet is about today. */
  dailyCharges: totalsOf(thisMonth).messageCharges / thisMonth.days,
  failedPercent: 2.1,
};

/** The demo month always stops on the same day, so that day is "now" for anything dated beside it. */
export function demoNow() {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), thisMonth.days, 10).getTime();
}

/** Days with their own figures: last month, then this month so far. Each carries the same day a month earlier. */
const dated = () => {
  const days = PERIODS.slice(0, 2)
    .reverse()
    .flatMap((period) => dailyOf(period).filter((d) => !d.projected).map((day) => ({ ...day, period })));
  const now = new Date(demoNow());
  return days.map((day, i) => ({ ...day, date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days.length - 1) + i) }));
};

/** "1 Dec – 20 Dec 2026": the days a period's figures cover. Projected days are not in them. */
export function dateRangeOf(period: Period) {
  const now = new Date(demoNow());
  const [year, month] = [now.getFullYear(), now.getMonth()];
  const [from, to] =
    period.dates ??
    (period.id === 'last'
      ? [new Date(year, month - 1, 1), new Date(year, month, 0)]
      : [new Date(year, month, now.getDate() - period.days + 1), now]);
  const end = `${shortDay(to)} ${to.getFullYear()}`;
  if (isoDay(from) === isoDay(to)) return end;
  return `${shortDay(from)}${from.getFullYear() === to.getFullYear() ? '' : ` ${from.getFullYear()}`} – ${end}`;
}

/** As `<input type="date">` writes it. */
const isoDay = (date: Date) => date.toLocaleDateString('en-CA');
const shortDay = (date: Date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** The first and last days a custom range can take, and the last week as a start. */
export function customBounds() {
  const days = dated();
  return { min: isoDay(days[0].date), max: isoDay(days[days.length - 1].date), from: isoDay(days[days.length - 7].date) };
}

/** A period cut to two dates; null when they are missing, reversed or outside the days on file. */
export function customPeriod(from: string, to: string): Period | null {
  const days = dated();
  const first = days.findIndex((d) => isoDay(d.date) === from);
  const last = days.findIndex((d) => isoDay(d.date) === to);
  if (first < 0 || last < first) return null;
  const range = days.slice(first, last + 1);
  const sum = (of: (day: (typeof range)[number]) => number) => Math.round(range.reduce((total, day) => total + of(day), 0));
  /** A day's figure split the way its own month splits it. */
  const share = (day: (typeof range)[number], part: (p: Period) => number, whole: (s: Source) => number) =>
    part(day.period) / day.period.sources.reduce((total, s) => total + whole(s), 0);
  const chargesOf = (d: (typeof range)[number]) => d.current.spend - planFee(1);
  const amountsOf = (part: typeof range, key: 'current' | 'previous'): Amounts => ({
    revenue: part.reduce((n, d) => n + d[key].revenue, 0),
    charges: part.reduce((n, d) => n + d[key].spend - planFee(1), 0),
    orders: part.reduce((n, d) => n + d[key].orders, 0),
  });
  const title = first === last ? shortDay(range[0].date) : `${shortDay(range[0].date)} to ${shortDay(range[range.length - 1].date)}`;

  return {
    id: 'custom',
    label: 'Custom',
    title,
    dates: [range[0].date, range[range.length - 1].date],
    days: range.length,
    comparedWith: 'the same days a month earlier',
    charges: PERIODS[0].charges.map(({ category }) => ({
      category,
      amount: sum((d) => {
        const all = d.period.charges.reduce((n, c) => n + c.amount, 0);
        return chargesOf(d) * ((d.period.charges.find((c) => c.category === category)?.amount ?? 0) / all);
      }),
      previous: sum((d) => {
        const all = d.period.charges.reduce((n, c) => n + c.previous, 0);
        return (d.previous.spend - planFee(1)) * ((d.period.charges.find((c) => c.category === category)?.previous ?? 0) / all);
      }),
    })),
    sources: PERIODS[0].sources.map(({ name, top, low }) => {
      const of = (p: Period) => p.sources.find((s) => s.name === name)!;
      const revenue = sum((d) => d.current.revenue * share(d, (p) => of(p).revenue, (s) => s.revenue));
      const cost = sum((d) => chargesOf(d) * share(d, (p) => of(p).cost, (s) => s.cost));
      const previousRevenue = sum((d) => d.previous.revenue * share(d, (p) => of(p).previousRevenue, (s) => s.previousRevenue));
      const whole = PERIODS[0].sources.find((s) => s.name === name)!;
      const scaled = (list: typeof top) =>
        list.map((t) => ({ name: t.name, revenue: Math.round((t.revenue / whole.revenue) * revenue), cost: Math.round((t.cost / whole.cost) * cost) }));
      return { name, revenue, cost, previousRevenue, top: scaled(top), low: scaled(low) };
    }),
    orders: sum((d) => d.current.orders),
    influenced: sum((d) => d.current.revenue * (d.period.influenced / d.period.sources.reduce((n, s) => n + s.revenue, 0))),
    weeks: Array.from({ length: Math.ceil(range.length / 7) }, (_, i) => {
      const part = range.slice(i * 7, i * 7 + 7);
      const [a, b] = [part[0].date.getDate(), part[part.length - 1].date.getDate()];
      return { label: a === b ? `${a}` : `${a}–${b}`, days: part.length, ...amountsOf(part, 'current'), previous: amountsOf(part, 'previous') };
    }),
  };
}

const sendTime = (sentOn: string) => {
  const [date, time] = sentOn.split(', ');
  return toTimestamp(`${time}, ${date}`) ?? 0;
};

/** The first scheduled broadcast still to come (they are listed soonest first); undefined when none is. */
export const nextBroadcast = (now: number) => DEMO_SCHEDULED_BROADCASTS.find(({ sentOn }) => sendTime(sentOn) > now);

/** Whether the wallet, at its current pace, is still in credit when the next broadcast goes out. */
export function coverOf(now: number) {
  const next = nextBroadcast(now);
  const days = daysOfBalance(HEALTH.balance, HEALTH.dailyCharges);
  if (!next || days === null) return null;
  return now + days * 24 * 60 * 60 * 1000 > sendTime(next.sentOn)
    ? 'Should last past your next broadcast'
    : 'Runs out before your next broadcast';
}

/** Under this many days of balance, or over this share of failures, the page warns. */
const LOW_BALANCE_DAYS = 7;
const HIGH_FAILED_PERCENT = 5;

/** What could stop the next send, in words. */
/** Where the wallet stands. A balance below zero is being spent on credit. */
export function walletOf(balance: number, dailyCharges = HEALTH.dailyCharges) {
  const days = daysOfBalance(balance, dailyCharges);
  const lasts = days === null ? 'No message charges yet' : `Lasts about ${days} days`;
  if (balance < 0) return { state: 'credit', status: 'On credit', label: 'Used on credit', value: rupees(-balance), note: 'Add funds to clear it', warning: true } as const;
  if (balance === 0) return { state: 'empty', status: 'No balance', label: 'Wallet balance', value: rupees(0), note: 'Add funds to keep sending', warning: true } as const;
  const low = days !== null && days < LOW_BALANCE_DAYS;
  return { state: low ? 'low' : 'healthy', status: low ? 'Low balance' : 'Healthy', label: 'Wallet balance', value: rupees(balance), note: lasts, warning: low } as const;
}

export function healthOf(now: number, balance = HEALTH.balance, failedPercent = HEALTH.failedPercent) {
  const next = nextBroadcast(now);
  const failing = failedPercent > HIGH_FAILED_PERCENT;
  return {
    wallet: walletOf(balance),
    failed: {
      label: 'Failed messages',
      value: `${failedPercent}%`,
      note: failing ? 'Higher than usual' : 'Within the normal range',
      warning: failing,
    },
    next: {
      label: 'Next broadcast',
      value: next?.name ?? 'None scheduled',
      note: next?.sentOn ?? 'No broadcasts are waiting to send',
      warning: false,
    },
  };
}
