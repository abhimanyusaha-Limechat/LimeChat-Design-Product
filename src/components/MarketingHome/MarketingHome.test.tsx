import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarketingHome, greeting } from './MarketingHome';
import { SpendChart } from './SpendChart';
import { Suggestions } from './Suggestions';
import { PERIODS, daysOfBalance, planFee, projectMonth, returnPerRupee, totalsOf } from '../../data/marketingHomeDemo';

beforeEach(() => {
  window.location.hash = '#/marketing/home';
});
afterEach(cleanup);

describe('return maths', () => {
  it('pro-rates the plan fee, and refuses to divide by or project from too little', () => {
    expect(planFee(15)).toBe(12_500);
    expect(returnPerRupee(100, 0)).toBeNull();
    expect(projectMonth(640_000, 20)).toBe(960_000);
    expect(projectMonth(640_000, 6)).toBeNull();
    expect(daysOfBalance(15_000, 2_410)).toBe(6);
    expect(daysOfBalance(15_000, 0)).toBeNull();
  });

  // The page shows these side by side, so they must add up.
  it.each(PERIODS)('$label: categories, sources and weeks agree', (period) => {
    const { messageCharges, revenue } = totalsOf(period);
    const actual = period.weeks.filter((w) => !w.projected);
    expect(period.sources.reduce((n, s) => n + s.cost, 0)).toBe(messageCharges);
    expect(actual.reduce((n, w) => n + w.charges, 0)).toBe(messageCharges);
    expect(actual.reduce((n, w) => n + w.revenue, 0)).toBe(revenue);
    expect(actual.reduce((n, w) => n + w.days, 0)).toBe(period.days);
  });
});

describe('MarketingHome', () => {
  it('greets by first name and time of day', () => {
    expect([4, 12, 17].map((h) => greeting('Aditi Rao', h))).toEqual([
      'Good morning, Aditi',
      'Good afternoon, Aditi',
      'Good evening, Aditi',
    ]);
  });

  it('leads with the return and drops the projection for past periods', async () => {
    render(<MarketingHome userName="Aditi Rao" />);
    expect(screen.getByRole('heading', { name: '₹9.9 in sales for every ₹1 spent' })).toBeTruthy();
    expect(screen.getByText(/On pace for about/)).toBeTruthy();

    await userEvent.click(screen.getByRole('tab', { name: 'Last month' }));
    expect(screen.getByRole('heading', { name: '₹9.6 in sales for every ₹1 spent' })).toBeTruthy();
    expect(screen.queryByText(/On pace for about/)).toBeNull();
  });

  it('copies a summary that says what was counted', async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText');
    render(<MarketingHome userName="Aditi Rao" />);
    await user.click(screen.getByRole('button', { name: 'Copy summary' }));
    expect(write).toHaveBeenCalledWith(expect.stringContaining('₹6,40,000 in sales from link clicks (₹9.9 for every ₹1)'));
    expect(screen.getByText('Summary copied')).toBeTruthy();
  });

  it('shows setup steps, not zeros, before there is data', async () => {
    window.location.hash = '#/marketing/home?state=zero';
    render(<MarketingHome userName="Aditi Rao" />);
    expect(screen.queryByText(/for every ₹1/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Create a customer segment' }));
    expect(window.location.hash).toBe('#/marketing/segments');
  });

  it('charts daily averages, so a 3-day stretch does not look like a drop', () => {
    render(<SpendChart period={PERIODS[0]} />);
    const short = screen.getByRole('img', { name: /^28–30, 3 days, projected, ₹96,000 sales/ });
    expect(short.textContent).toContain('₹32.0K');
    expect(screen.getByText('Each ₹1 spent brought in ₹9.3 in 1–7, and ₹10.6 in 15–20.')).toBeTruthy();
  });

  it('says so when there is nothing to suggest', () => {
    render(<Suggestions suggestions={[]} projected={null} onOpen={() => {}} />);
    expect(screen.getByText('Nothing to suggest right now.')).toBeTruthy();
  });
});
