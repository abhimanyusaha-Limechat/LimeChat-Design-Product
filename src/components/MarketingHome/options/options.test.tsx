import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PERIODS, coverOf, dailyOf, demoNow, nextBroadcast, spendBySource, totalsOf } from '../../../data/marketingHomeDemo';
import { MarketingHome } from '../MarketingHome';
import { ticksFor } from './Columns';

const open = (version: 'a' | 'b' | 'c') => {
  window.location.hash = `#/marketing/home?state=${version}`;
  render(<MarketingHome />);
};
const reading = () => screen.getByRole('slider').getAttribute('aria-valuetext');

beforeEach(() => {
  window.location.hash = '';
});
afterEach(cleanup);

describe('figures the versions share', () => {
  // The daily split is simulated, so it must still add up to the totals beside it.
  it.each(PERIODS)('$label: days and spend add up to the totals', (period) => {
    const { revenue, spend } = totalsOf(period);
    const real = dailyOf(period).filter((d) => !d.projected);
    const sum = (key: 'revenue' | 'spend' | 'orders') => real.reduce((n, d) => n + d.current[key], 0);
    expect(real).toHaveLength(period.days);
    expect(sum('revenue')).toBeCloseTo(revenue, 4);
    expect(sum('spend')).toBeCloseTo(spend, 4);
    expect(sum('orders')).toBeCloseTo(period.orders, 4);
    expect(real.reduce((n, d) => n + d.previous.revenue, 0)).toBeCloseTo(
      period.sources.reduce((n, s) => n + s.previousRevenue, 0),
      4,
    );
    expect(spendBySource(period).reduce((n, r) => n + r.amount, 0)).toBeCloseTo(spend, 4);
  });

  it('says whether the wallet covers the next broadcast', () => {
    const { sentOn } = nextBroadcast(new Date(2026, 9, 5, 11).getTime()) ?? {};
    expect(sentOn).toBe('05 October 2026, 12:00 PM');
    expect(coverOf(new Date(2026, 9, 5, 11).getTime())).toBe('Should last past your next broadcast');
    // The next one after this is eight days off, and the wallet lasts six.
    expect(coverOf(new Date(2026, 9, 5, 13).getTime())).toBe('Runs out before your next broadcast');
    expect(coverOf(new Date(2030, 0, 1).getTime())).toBeNull();
  });

  it('dates everything from the day the demo month has reached', () => {
    expect(new Date(demoNow()).getDate()).toBe(PERIODS[0].days);
  });

  it('keeps gridlines round and few', () => {
    expect(ticksFor(41_000)).toEqual([0, 10_000, 20_000, 30_000, 40_000, 50_000]);
    expect(ticksFor(0)).toEqual([0, 1]);
  });
});

describe('Version A: Statement', () => {
  it('reads any day from the keyboard, and marks the ones still to come', () => {
    open('a');
    const chart = screen.getByRole('slider');
    fireEvent.focus(chart);
    expect(reading()).toBe('Day 20, ₹6,40,000 so far, against ₹5,71,000 for the same days last month');
    fireEvent.keyDown(chart, { key: 'End' });
    expect(reading()).toBe('Day 30, ₹9,60,000 expected so far, against ₹8,80,000 for the same days last month');
    fireEvent.blur(chart);
    expect(screen.getByText('₹6,40,000')).toBeTruthy();
  });
});

describe('Version B: Explorer', () => {
  it('keeps working when the new period has fewer columns than the one being read', async () => {
    open('b');
    const chart = screen.getByRole('slider');
    fireEvent.focus(chart);
    fireEvent.keyDown(chart, { key: 'End' });
    fireEvent.click(screen.getByRole('tab', { name: 'Last 90 days' }));
    expect(await screen.findByRole('heading', { name: 'Marketing, last 90 days' })).toBeTruthy();
    expect(screen.getByRole('slider').getAttribute('aria-valuemax')).toBe('9');
  });

  it('charts the chosen figure, and filters the campaigns', async () => {
    open('b');
    await userEvent.click(screen.getByRole('tab', { name: /^Orders/ }));
    expect(screen.getByRole('slider').getAttribute('aria-label')).toBe('Orders, by day');
    await userEvent.click(screen.getByRole('tab', { name: 'Flows' }));
    expect(screen.getByText('Abandoned Cart Recovery')).toBeTruthy();
    expect(screen.queryByText('Diwali Mega Sale Blast')).toBeNull();
  });
});

describe('Version C: Money flow', () => {
  it('shows the message for the chosen idea, and opens where it is made', async () => {
    open('c');
    expect(screen.getByRole('heading', { name: 'Every ₹1 brought back ₹9.9 in sales' })).toBeTruthy();
    const ideas = screen.getByRole('region', { name: 'What to send next' });
    await userEvent.click(within(ideas).getByRole('radio', { name: /Message customers not contacted/ }));
    expect(within(ideas).getByText(/it has been a while/)).toBeTruthy();
    await userEvent.click(within(ideas).getByRole('button', { name: /Build segment/i }));
    expect(window.location.hash).toContain('/marketing/segments');
  });

  // Green marks Flows as the best earner, so that has to stay true.
  it.each(PERIODS)('$label: Flows earns the most for each ₹1 of messages', ({ sources }) => {
    const best = [...sources].sort((a, b) => b.revenue / b.cost - a.revenue / a.cost)[0];
    expect(best.name).toBe('Flows');
  });
});

describe('switching versions', () => {
  it('offers all four, keeping the chosen period, the link and the focus', async () => {
    window.location.hash = '#/marketing/home';
    render(<MarketingHome />);
    const switcher = screen.getByRole<HTMLSelectElement>('combobox', { name: 'State of this screen' });
    expect([...switcher.options].map((o) => o.label)).toEqual([
      'Original',
      'Version A: Statement',
      'Version B: Explorer',
      'Version C: Money flow',
      'Wallet: healthy',
      'Wallet: no balance',
      'Wallet: on credit',
      'Messages: failing',
      'Zero state',
    ]);
    await userEvent.click(screen.getByRole('tab', { name: 'Last month' }));

    // One thing only that version shows.
    const only = {
      a: () => screen.getByText('Total sales, day by day'),
      b: () => screen.getByRole('heading', { name: 'Ready to send?' }),
      c: () => screen.getByRole('heading', { name: /^Every ₹1 brought back/ }),
      data: () => screen.getByRole('heading', { name: /in sales for every ₹1 spent/ }),
    };
    switcher.focus();
    for (const [id, find] of Object.entries(only)) {
      await userEvent.selectOptions(switcher, id);
      expect(find()).toBeTruthy();
      expect(screen.getByRole('heading', { level: 1, name: 'Marketing, last month' })).toBeTruthy();
      expect(document.activeElement).toBe(switcher);
      expect(window.location.hash.includes(`state=${id}`)).toBe(id !== 'data');
    }
  });
});
