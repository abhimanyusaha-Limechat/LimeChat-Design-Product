/** Version A. Reads like an account statement: one figure, one line, then plain rows on one grid. No cards. */
import { useState, type ReactNode } from 'react';
import { Button } from '../../Button';
import {
  SUGGESTIONS,
  campaignsOf,
  changeOf,
  coverOf,
  dailyOf,
  demoNow,
  healthOf,
  ratio,
  returnPerRupee,
  rupees,
  spendBySource,
  totalsOf,
} from '../../../data/marketingHomeDemo';
import { CountingNotes } from '../CountingNotes';
import { TotalLine } from './TotalLine';
import { AddFunds, BarRow, WarningIcon, range, type OptionProps } from './shared';

const runningTotal = (list: number[]) => {
  let sum = 0;
  return list.map((n) => (sum += n));
};

function Row({ title, note, children, ...anchor }: { title: string; note?: string; children: ReactNode; 'data-anchor': string }) {
  return (
    <section className="lc-mho-a__row" {...anchor}>
      <div>
        <h2>{title}</h2>
        {note && <p className="lc-mho__muted">{note}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function Statement({ period, title, controls, onOpen }: OptionProps) {
  const [reading, setActive] = useState<number | null>(null);
  const days = dailyOf(period);
  const { revenue, spend } = totalsOf(period);
  const perRupee = returnPerRupee(revenue, spend);
  const now = demoNow();
  const { wallet, failed, next } = healthOf(now);
  const cover = coverOf(now);

  const sales = runningTotal(days.map((d) => d.current.revenue));
  const before = runningTotal(days.map((d) => d.previous.revenue));
  const actual = days.filter((d) => !d.projected).length;
  const last = days.length - 1;
  // One scale for both sources, so a longer bar always means more sales.
  const largest = Math.max(...period.sources.map((s) => s.revenue));
  // A shorter period may not have the day that was being read.
  const active = reading !== null && reading <= last ? reading : null;
  const shown = active ?? actual - 1;
  const expected = shown >= actual;
  const change = changeOf(sales[shown], before[shown]);

  return (
    <div className="lc-mho-a">
      <header className="lc-mho__header">
        <h1>{title}</h1>
        {controls}
      </header>

      <div className="lc-mho-a__hero" data-anchor="marketing-home-return">
        <div>
          <p className="lc-mho-a__figure" data-expected={expected}>
            {rupees(sales[shown])}
          </p>
          <p className="lc-mho-a__sentence">
            {expected ? 'expected in sales' : 'in sales'}
            {active !== null && ` by day ${shown + 1}`}
            {change !== null && (
              <>
                , <strong data-down={change < 0}>{change === 0 ? 'level with' : `${Math.abs(change)}% ${change > 0 ? 'up' : 'down'}`}</strong>
                {change === 0 ? ' ' : ' on '}
                {rupees(before[shown])} for {period.comparedWith}
              </>
            )}
          </p>
        </div>
        <dl>
          <div>
            <dt>Spent</dt>
            <dd>{rupees(spend)}</dd>
          </div>
          <div>
            <dt>
              Sales per ₹1 <CountingNotes />
            </dt>
            <dd>{perRupee === null ? 'None yet' : ratio(perRupee)}</dd>
          </div>
          <div>
            <dt>Orders</dt>
            <dd>{period.orders.toLocaleString('en-IN')}</dd>
          </div>
        </dl>
      </div>

      <section data-anchor="marketing-home-chart">
        <h2 className="lc-mho-a__caption">{actual <= last ? 'Total sales so far' : 'Total sales'}, day by day</h2>
        <TotalLine
          label="Total sales so far, by day"
          values={sales}
          previous={before}
          actual={actual}
          active={active}
          onActive={setActive}
          describe={(i) => `Day ${i + 1}, ${rupees(sales[i])}${i >= actual ? ' expected' : ''} so far, against ${rupees(before[i])} for ${period.comparedWith}`}
          end={
            <>
              <strong>{rupees(sales[last])}</strong> {actual <= last ? 'expected' : period.label.toLowerCase()}
            </>
          }
          previousEnd={
            <>
              <strong>{rupees(before[last])}</strong> {period.id === 'month' ? 'last month' : period.comparedWith}
            </>
          }
        />
      </section>

      <Row title="Before your next send" data-anchor="marketing-home-health">
        <ul className="lc-mho-a__grid">
          <li data-warning={wallet.warning}>
            <span className="lc-mho__muted">{wallet.label}</span>
            <strong>{wallet.value}</strong>
            <span className="lc-mho-a__note">
              {wallet.warning && <WarningIcon />}
              {wallet.note}
            </span>
            {cover && <span className="lc-mho-a__note">{cover}</span>}
            <AddFunds low={wallet.warning} />
          </li>
          <li>
            <span className="lc-mho__muted">{next.label}</span>
            <strong>{next.value}</strong>
            <span className="lc-mho__muted">{next.note}</span>
            <Button size="xs" variant="outline" aria-label="View scheduled broadcasts" onClick={() => onOpen('broadcast')}>
              View
            </Button>
          </li>
          <li data-warning={failed.warning}>
            <span className="lc-mho__muted">{failed.label}</span>
            <strong>{failed.value}</strong>
            <span className="lc-mho-a__note">
              {failed.warning && <WarningIcon />}
              {failed.note}
            </span>
          </li>
        </ul>
      </Row>

      <Row title="What to do next" data-anchor="marketing-home-grow" note="Estimated from your own carts and past broadcasts.">
        <ul className="lc-mho-a__rows">
          {SUGGESTIONS.map((s) => (
            <li key={s.id} className="lc-mho-a__grid" data-wide="first">
              <div>
                <h3>{s.title}</h3>
                <p className="lc-mho__muted">{s.how}</p>
              </div>
              <div>
                <strong>{range(s)}</strong>
                <span className="lc-mho__muted">in sales, for about {rupees(s.cost)}</span>
                <Button size="xs" variant="outline" onClick={() => onOpen(s.opens)}>
                  {s.button}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Row>

      <Row title="Where your sales came from" data-anchor="marketing-home-sources" note="Sales per ₹1 here is before the plan fee, which both share.">
        <ul className="lc-mho-a__rows">
          {period.sources.map((s) => (
            <li key={s.name} className="lc-mho-a__grid" data-wide="last">
              <div>
                <h3>{s.name}</h3>
                <p className="lc-mho-a__sub">{rupees(s.revenue)}</p>
                <p className="lc-mho__muted">{rupees(s.cost)} in messages</p>
                <p className="lc-mho__muted">{ratio(returnPerRupee(s.revenue, s.cost) ?? 0)} in sales per ₹1</p>
              </div>
              <ul className="lc-mho__bars">
                {campaignsOf(s).map((c) => (
                  <BarRow key={c.name} label={c.name} amount={c.revenue} total={largest} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Row>

      <Row title="Where your spend went" data-anchor="marketing-home-spend">
        <div className="lc-mho-a__grid" data-wide="last">
          <div>
            <p className="lc-mho-a__sub">{rupees(spend)}</p>
            <p className="lc-mho__muted">{rupees(spend / period.orders)} for each order</p>
          </div>
          <ul className="lc-mho__bars" data-tone="spend">
            {spendBySource(period).map((r) => (
              <BarRow key={r.label} label={r.label} amount={r.amount} total={spend} />
            ))}
          </ul>
        </div>
      </Row>
    </div>
  );
}
