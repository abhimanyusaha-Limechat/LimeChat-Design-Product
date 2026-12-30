import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarketingHome } from './MarketingHome';
import { ReturnChart } from './ReturnChart';
import { Suggestions } from './Suggestions';
import { PERIODS, SUGGESTIONS, customBounds, customPeriod, daysOfBalance, nextBroadcast, planFee, projectMonth, returnPerRupee, totalsOf, walletOf } from '../../data/marketingHomeDemo';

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

describe('nextBroadcast', () => {
  it('skips broadcasts whose time has passed, and gives nothing once all have', () => {
    const at = (day: number, hour: number) => nextBroadcast(new Date(2026, 9, day, hour).getTime())?.sentOn;
    expect(at(5, 11)).toBe('05 October 2026, 12:00 PM');
    expect(at(5, 13)).toBe('13 October 2026, 08:30 AM');
    expect(nextBroadcast(new Date(2030, 0, 1).getTime())).toBeUndefined();
  });
});

describe('MarketingHome', () => {
  it('names the period, and keeps the wallet warning whichever one is open', async () => {
    render(<MarketingHome />);
    expect(screen.getByRole('heading', { level: 1, name: 'Marketing, this month so far' })).toBeTruthy();
    for (const name of ['Last month', 'Last 90 days']) {
      await userEvent.click(screen.getByRole('tab', { name }));
      expect(screen.getByRole('heading', { level: 1, name: `Marketing, ${name.toLowerCase()}` })).toBeTruthy();
      expect(screen.getByText('Lasts about 6 days').closest('li')?.dataset.warning).toBe('true');
    }
  });

  it('leads with the return and drops the projection for past periods', async () => {
    render(<MarketingHome />);
    expect(screen.getByRole('heading', { name: 'You got back ₹9.9 in sales for every ₹1 spent' })).toBeTruthy();
    expect(screen.getByText(/On pace for about/)).toBeTruthy();

    await userEvent.click(screen.getByRole('tab', { name: 'Last month' }));
    expect(screen.getByRole('heading', { name: 'You got back ₹9.6 in sales for every ₹1 spent' })).toBeTruthy();
    expect(screen.queryByText(/On pace for about/)).toBeNull();
  });

  it('puts each figure’s change beside it', () => {
    render(<MarketingHome />);
    const changes = ['You earned', 'You put in', 'Orders'].map(
      (name) => screen.getByRole('heading', { name }).nextElementSibling?.textContent,
    );
    expect(changes).toEqual(['₹6,40,000 Up 12%', '₹64,867 Up 6%', '412 Up 12%']);
  });

  it('takes custom dates, and says so when they are the wrong way round', async () => {
    const { min, max } = customBounds();
    // The whole of this month so far is the same figures as the tab for it.
    const monthStart = `${max.slice(0, 8)}01`;
    expect(totalsOf(customPeriod(monthStart, max)!).revenue).toBe(totalsOf(PERIODS[0]).revenue);
    expect(customPeriod(max, min)).toBeNull();

    render(<MarketingHome />);
    await userEvent.click(screen.getByRole('tab', { name: 'Custom' }));
    fireEvent.change(screen.getByLabelText('From'), { target: { value: monthStart } });
    expect(screen.getByRole('heading', { name: 'You got back ₹9.9 in sales for every ₹1 spent' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('To'), { target: { value: min } });
    expect(screen.getByRole('alert').textContent).toContain('on or before');
  });

  it('jumps to a section from the sidebar', async () => {
    render(<MarketingHome />);
    const wallet = await screen.findByRole('button', { name: 'Wallet' });
    await userEvent.click(wallet);
    expect(wallet.getAttribute('aria-current')).toBe('true');
    expect(document.activeElement?.textContent).toContain('Wallet balance');
  });

  it('shows where the wallet stands in a chip, in each of its states', () => {
    expect([80_000, 15_000, 0, -4_500].map((b) => walletOf(b).state)).toEqual(['healthy', 'low', 'empty', 'credit']);

    window.location.hash = '#/marketing/home?state=wallet-credit';
    render(<MarketingHome />);
    expect(screen.getByRole('button', { name: 'Wallet ₹4,500, On credit' }).textContent).toBe('−₹4,500');
  });

  it('goes from a figure to the broadcast and flow breakdown', async () => {
    render(<MarketingHome />);
    await userEvent.click(await screen.findByRole('button', { name: 'See breakdown for you earned' }));
    expect(document.activeElement?.textContent).toContain('Where your sales came from');
    expect(screen.getByRole('button', { name: 'Campaigns' }).getAttribute('aria-current')).toBe('true');
  });

  it('jumps to the projections, for the running month only', async () => {
    render(<MarketingHome />);
    await userEvent.click(await screen.findByRole('button', { name: 'See projections' }));
    expect(document.activeElement?.textContent).toContain('Sales for every');
    await userEvent.click(screen.getByRole('tab', { name: 'Last month' }));
    expect(screen.queryByRole('button', { name: 'See projections' })).toBeNull();
  });

  it('downloads a summary that says what was counted', async () => {
    const saved: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => (saved.push(blob), 'blob:summary'));
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<MarketingHome />);
    await userEvent.click(screen.getByRole('button', { name: 'Download summary' }));
    const text = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.readAsText(saved[0]);
    });
    expect(text).toContain('₹6,40,000 in sales from link clicks (₹9.9 for every ₹1)');
    expect(screen.getByText('Summary downloaded')).toBeTruthy();
    click.mockRestore();
  });

  it('shows setup steps, not zeros, before there is data', async () => {
    window.location.hash = '#/marketing/home?state=zero';
    render(<MarketingHome />);
    expect(screen.queryByText(/for every ₹1/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Create a customer segment' }));
    expect(window.location.hash).toBe('#/marketing/segments');
  });

  it('puts what to do next above the charts', () => {
    render(<MarketingHome />);
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles.indexOf('Grow your revenue')).toBeLessThan(titles.indexOf('Sales for every ₹1 spent'));
  });

  it('explains the counting from the info icon', async () => {
    render(<MarketingHome />);
    await userEvent.hover(screen.getByRole('button', { name: 'How we count this' }));
    expect((await screen.findByRole('tooltip')).textContent).toContain('within 24 hours of clicking your link');
  });

  it('charts the return, with projected stretches marked and left out of the summary', () => {
    render(<ReturnChart period={PERIODS[0]} />);
    expect(screen.getByRole('img', { name: /^15–20, 6 days, ₹10.6 in sales per ₹1/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^28–30, 3 days, projected, ₹9.9 in sales per ₹1, ₹96,000 sales/ })).toBeTruthy();
    expect(screen.getByText('Up from ₹9.3 in 1–7 to ₹10.6 in 15–20.')).toBeTruthy();
  });

  it('says when the return fell or held steady', () => {
    const [first, ...rest] = PERIODS[0].weeks;
    const { rerender } = render(<ReturnChart period={{ ...PERIODS[0], weeks: [rest[1], first] }} />);
    expect(screen.getByText('Down from ₹10.6 in 15–20 to ₹9.3 in 1–7.')).toBeTruthy();
    rerender(<ReturnChart period={{ ...PERIODS[0], weeks: [first, { ...first, label: '8–14' }] }} />);
    expect(screen.getByText('Steady at ₹9.3 from 1–7 to 8–14.')).toBeTruthy();
  });

  it('opens a suggestion, and explains its estimate without opening it', async () => {
    const onOpen = vi.fn();
    render(<Suggestions suggestions={SUGGESTIONS.slice(0, 1)} projected={null} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: /^How we estimated this/ }));
    expect((await screen.findByRole('tooltip')).textContent).toContain('1,900 carts');
    expect(onOpen).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Open flows' }));
    expect(onOpen).toHaveBeenCalledWith('automation-flows');
  });

  it('says so when there is nothing to suggest', () => {
    render(<Suggestions suggestions={[]} projected={null} onOpen={() => {}} />);
    expect(screen.getByText('Nothing to suggest right now.')).toBeTruthy();
  });
});
