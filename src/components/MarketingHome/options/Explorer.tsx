/** Version B. A working dashboard: four measures drive one chart, what needs doing sits beside it. */
import { useState } from 'react';
import { DataTable, DataTableHead, DataTableRow, DataTableSortHeader, useTableSort } from '../../DataTable';
import { SegmentedTabs } from '../../SegmentedTabs';
import { Icon } from '../../icons';
import {
  SUGGESTIONS,
  coverOf,
  dailyOf,
  demoNow,
  healthOf,
  ratio,
  returnPerRupee,
  changeOf,
  rupees,
  spendBySource,
  totalsOf,
  type Day,
  type Figures,
  type Period,
} from '../../../data/marketingHomeDemo';
import { CountingNotes } from '../CountingNotes';
import { Columns, type Column } from './Columns';
import { AddFunds, BarRow, WarningIcon, range, type OptionProps } from './shared';

const count = (n: number) => Math.round(n).toLocaleString('en-IN');

const METRICS: { id: string; label: string; of: (f: Figures) => number; format: (n: number) => string; neutral?: boolean }[] = [
  { id: 'sales', label: 'Sales', of: (f) => f.revenue, format: rupees },
  // More spend is neither good nor bad, so its change stays grey.
  { id: 'spend', label: 'Spend', of: (f) => f.spend, format: rupees, neutral: true },
  { id: 'return', label: 'Sales per ₹1', of: (f) => returnPerRupee(f.revenue, f.spend) ?? 0, format: ratio },
  { id: 'orders', label: 'Orders', of: (f) => f.orders, format: count },
];

const sum = (list: Figures[]): Figures =>
  list.reduce((a, b) => ({ revenue: a.revenue + b.revenue, spend: a.spend + b.spend, orders: a.orders + b.orders }));

/** Columns stay readable up to a month of days; longer periods are grouped. */
const MAX_COLUMNS = 31;
const GROUP = 10;

function columnsOf(days: Day[], size: number, of: (f: Figures) => number): Column[] {
  return Array.from({ length: Math.ceil(days.length / size) }, (_, i) => {
    const part = days.slice(i * size, (i + 1) * size);
    return {
      label: size === 1 ? `Day ${i + 1}` : `Days ${i * size + 1}–${i * size + part.length}`,
      value: of(sum(part.map((d) => d.current))),
      previous: of(sum(part.map((d) => d.previous))),
      projected: part.some((d) => d.projected),
    };
  });
}

function Trend({ period }: { period: Period }) {
  const [metricId, setMetricId] = useState(METRICS[0].id);
  const [reading, setActive] = useState<number | null>(null);
  const metric = METRICS.find((m) => m.id === metricId) ?? METRICS[0];
  const days = dailyOf(period);
  const actual = days.filter((d) => !d.projected);
  const now = sum(actual.map((d) => d.current));
  const before = sum(actual.map((d) => d.previous));
  const size = days.length > MAX_COLUMNS ? GROUP : 1;
  const columns = columnsOf(days, size, metric.of);
  // A shorter period may not have the column that was being read.
  const active = reading !== null && reading < columns.length ? reading : null;

  return (
    <section className="lc-mho-b__panel lc-mho-b__trend" aria-label="Results" data-anchor="marketing-home-chart">
      <div className="lc-mho-b__metrics" role="tablist" aria-label="Measure to chart">
        {METRICS.map((m) => {
          const change = changeOf(m.of(now), m.of(before));
          return (
            <button key={m.id} type="button" role="tab" aria-selected={m.id === metric.id} onClick={() => setMetricId(m.id)}>
              <span>{m.label}</span>
              <strong>{m.format(m.of(now))}</strong>
              {change !== null && (
                <span className="lc-mho-b__change" data-tone={m.neutral ? 'neutral' : change < 0 ? 'down' : 'up'}>
                  <Icon name="arrow-up" size={12} style={change < 0 ? { transform: 'rotate(180deg)' } : undefined} />
                  <span className="lc-mho__sr-only">{change < 0 ? 'Down' : 'Up'}</span>
                  {Math.abs(change)}%
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="lc-mho-b__chart" role="tabpanel" aria-label={metric.label}>
        <div className="lc-mho-b__legend">
          <h2>
            {metric.label} {size > 1 ? `every ${size} days` : 'by day'}
          </h2>
          <CountingNotes />
          <span data-key="current">{period.label}</span>
          {actual.length < days.length && <span data-key="projected">Projected</span>}
          <span data-key="previous">{period.comparedWith[0].toUpperCase() + period.comparedWith.slice(1)}</span>
        </div>
        <Columns
          label={`${metric.label}, ${size > 1 ? `every ${size} days` : 'by day'}`}
          columns={columns}
          format={metric.format}
          active={active}
          onActive={setActive}
          comparedWith={period.comparedWith}
        />
      </div>
    </section>
  );
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'Broadcasts', label: 'Broadcasts' },
  { id: 'Flows', label: 'Flows' },
];

function Campaigns({ period }: { period: Period }) {
  const [filter, setFilter] = useState('all');
  const { revenue } = totalsOf(period);
  const sources = period.sources.filter((s) => filter === 'all' || s.name === filter);
  const rows = sources
    .flatMap((s) => s.top.map((c) => ({ ...c, source: s.name, perRupee: returnPerRupee(c.revenue, c.cost) ?? 0 })));
  const { sorted, sort, toggle } = useTableSort(rows, (row, key: 'name' | 'source' | 'revenue' | 'cost' | 'perRupee') => row[key], {
    key: 'revenue',
    dir: 'desc',
  });
  const header = { sort, onSort: toggle };
  const best = Math.max(...rows.map((r) => r.revenue));
  // Stays last however the table is sorted, so the rows still add up to the total.
  const rest = (key: 'revenue' | 'cost') => sources.reduce((n, s) => n + s[key], 0) - rows.reduce((n, r) => n + r[key], 0);
  return (
    <section className="lc-mho-b__panel lc-mho-b__campaigns" aria-labelledby="lc-mho-b-campaigns" data-anchor="marketing-home-sources">
      <div className="lc-mho-b__head">
        <h2 id="lc-mho-b-campaigns">Where your sales came from</h2>
        <SegmentedTabs ariaLabel="Type of campaign" tabs={FILTERS} value={filter} onChange={setFilter} />
      </div>
      <DataTable aria-label="Campaigns" data-anchor="marketing-home-campaigns">
        <DataTableHead>
          <DataTableSortHeader label="Campaign" sortKey="name" {...header} />
          <DataTableSortHeader label="Type" sortKey="source" {...header} />
          <DataTableSortHeader label="Sales" sortKey="revenue" {...header} />
          <div role="columnheader">Share of sales</div>
          <DataTableSortHeader label="Message cost" sortKey="cost" {...header} />
          <DataTableSortHeader label="Per ₹1 of messages" sortKey="perRupee" {...header} />
        </DataTableHead>
        {sorted.map((row) => (
          <DataTableRow key={row.name}>
            <div role="cell">{row.name}</div>
            <div role="cell">{row.source}</div>
            <div role="cell">{rupees(row.revenue)}</div>
            <div role="cell" className="lc-mho-b__share">
              <i style={{ width: `${(row.revenue / best) * 88}px` }} aria-hidden="true" />
              {Math.round((row.revenue / revenue) * 100)}%
            </div>
            <div role="cell">{rupees(row.cost)}</div>
            <div role="cell">{ratio(row.perRupee)}</div>
          </DataTableRow>
        ))}
        <DataTableRow className="lc-mho-b__rest">
          <div role="cell">All other campaigns</div>
          <div role="cell" />
          <div role="cell">{rupees(rest('revenue'))}</div>
          <div role="cell" className="lc-mho-b__share">
            {Math.round((rest('revenue') / revenue) * 100)}%
          </div>
          <div role="cell">{rupees(rest('cost'))}</div>
          <div role="cell">{ratio(returnPerRupee(rest('revenue'), rest('cost')) ?? 0)}</div>
        </DataTableRow>
      </DataTable>
    </section>
  );
}

export function Explorer({ period, title, controls, onOpen }: OptionProps) {
  const now = demoNow();
  const { wallet, failed, next } = healthOf(now);
  const cover = coverOf(now);
  const { spend } = totalsOf(period);
  return (
    <div className="lc-mho-b">
      <header className="lc-mho__header">
        <div>
          <h1>{title}</h1>
          <p className="lc-mho__muted">Compared with {period.comparedWith}</p>
        </div>
        {controls}
      </header>
      <div className="lc-mho-b__grid">
        <Trend period={period} />

        <div className="lc-mho-b__rail">
          <section className="lc-mho-b__panel" aria-labelledby="lc-mho-b-ready" data-anchor="marketing-home-health">
            <h2 id="lc-mho-b-ready">Ready to send?</h2>
            <div className="lc-mho-b__wallet" data-warning={wallet.warning}>
              <div>
                <span>{wallet.label}</span>
                <strong>{wallet.value}</strong>
              </div>
              <AddFunds low={wallet.warning} />
              <p>
                {wallet.warning && <WarningIcon />}
                <span>
                  {wallet.note}.{cover && ` ${cover}.`}
                </span>
              </p>
            </div>
            <dl>
              <div>
                <dt>{next.label}</dt>
                <dd>
                  <button type="button" onClick={() => onOpen('broadcast')}>
                    {next.value}
                  </button>
                  <span>{next.note}</span>
                </dd>
              </div>
              <div>
                <dt>{failed.label}</dt>
                <dd>
                  {failed.value}
                  <span>{failed.note}</span>
                </dd>
              </div>
            </dl>
          </section>
          <section className="lc-mho-b__panel lc-mho-b__todo" aria-labelledby="lc-mho-b-todo" data-anchor="marketing-home-grow">
            <h2 id="lc-mho-b-todo">Grow your revenue</h2>
            <ul>
              {SUGGESTIONS.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => onOpen(s.opens)}>
                    <span>
                      {s.title}
                      <span>
                        <strong>+{range(s)}</strong> for about {rupees(s.cost)}
                      </span>
                    </span>
                    <Icon name="chevron-right" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Campaigns period={period} />

        <section className="lc-mho-b__panel lc-mho-b__spend" aria-labelledby="lc-mho-b-spend" data-anchor="marketing-home-spend">
          <h2 id="lc-mho-b-spend">Where your spend went</h2>
          <p>
            <strong>{rupees(spend / period.orders)}</strong> for each order
          </p>
          <ul className="lc-mho__bars" data-tone="spend">
            {spendBySource(period).map((r) => (
              <BarRow key={r.label} label={r.label} amount={r.amount} total={spend} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
