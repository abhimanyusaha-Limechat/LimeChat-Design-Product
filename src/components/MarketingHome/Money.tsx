/** Where the money went in, and where the sales came from. */
import { Fragment } from 'react';
import { ratio, returnPerRupee, rupees, spendRows, totalsOf, type Period } from '../../data/marketingHomeDemo';

const share = (amount: number, total: number) => (total > 0 ? (amount / total) * 100 : 0);

/** The track is the whole, so bars compare across every list that has the same total.
    `label` is written inside it; `mark` draws a line where the bar stood before. */
function Bar({ percent, mark, label, title }: { percent: number; mark?: number; label?: string; title?: string }) {
  // A short fill cannot hold its label, so that one follows the fill and its line.
  const inside = percent >= 15;
  return (
    <span className="lc-mh__meter" aria-hidden="true" title={title}>
      <i style={{ width: `${percent}%` }} />
      {mark !== undefined && <b style={{ left: `${mark}%` }} />}
      {label && (
        <em style={{ left: `${inside ? 0 : Math.max(percent, mark ?? 0)}%` }}>
          {label}
        </em>
      )}
    </span>
  );
}

/** One named amount and its share of all sales. */
function Meter({ label, amount, total }: { label: string; amount: number; total: number }) {
  const percent = share(amount, total);
  return (
    <li>
      <div className="lc-mh__bar-head">
        <span>{label}</span>
        <strong>{rupees(amount)}</strong>
      </div>
      <Bar percent={percent} label={`${Math.round(percent)}%`} />
      <span className="lc-mh__sr-only">{Math.round(percent)}% of sales</span>
    </li>
  );
}

export function SpendSplit({ period }: { period: Period }) {
  const { spend } = totalsOf(period);
  const rows = spendRows(period);
  // One scale for the bars and their lines, wide enough for an earlier amount larger than all of this spend.
  const scale = Math.max(spend, ...rows.map((r) => r.previous ?? 0));
  return (
    <section className="lc-mh__card lc-mh__spend" aria-labelledby="lc-mh-spend" data-anchor="marketing-home-spend">
      <h2 id="lc-mh-spend">Where your spend went</h2>
      <ul>
        {rows.map((r) => {
          const percent = `${Math.round(share(r.amount, spend))}%`;
          const before = r.previous === null ? undefined : `${rupees(r.previous)} ${period.comparedWith}`;
          return (
            <li key={r.label}>
              <div className="lc-mh__bar-head">
                <h3>{r.label}</h3>
                <strong>{rupees(r.amount)}</strong>
              </div>
              <Bar
                percent={share(r.amount, scale)}
                mark={r.previous === null ? undefined : share(r.previous, scale)}
                label={percent}
                title={before}
              />
              {/* The bar is drawn, so say what it shows. */}
              <span className="lc-mh__sr-only">{`${percent} of spend${before ? `, ${before}` : ''}`}</span>
            </li>
          );
        })}
      </ul>
      {rows.some((r) => r.previous !== null) && (
        <p className="lc-mh__muted lc-mh__spend-legend">
          <i aria-hidden="true" />
          Spend in {period.comparedWith}
        </p>
      )}
    </section>
  );
}

export function Sources({ period }: { period: Period }) {
  const { revenue } = totalsOf(period);
  const sources = period.sources.map((s) => ({ ...s, percent: share(s.revenue, revenue) }));
  return (
    <section className="lc-mh__card" aria-labelledby="lc-mh-sources" data-section="campaigns" data-anchor="marketing-home-sources">
      <h2 id="lc-mh-sources">Where your sales came from</h2>
      <div className="lc-mh__pair">
        {sources.map((s) => {
          const perRupee = returnPerRupee(s.revenue, s.cost);
          return (
            <div key={s.name}>
              <h3 className="lc-mh__key">{s.name}</h3>
              <p className="lc-mh__total">{rupees(s.revenue)}</p>
              <span className="lc-mh__sr-only">{Math.round(s.percent)}% of sales</span>
              <p className="lc-mh__muted">
                {rupees(s.cost)} message cost
                {perRupee !== null && `, ${ratio(perRupee)} in sales per ₹1 of it`}
              </p>
            </div>
          );
        })}
      </div>
      {/* One bar for all sales, cut where one source ends and the next begins. */}
      <span className="lc-mh__stack" aria-hidden="true">
        {sources.map((s) => (
          <i key={s.name} style={{ flexGrow: s.percent }}>
            <em>{Math.round(s.percent)}%</em>
          </i>
        ))}
      </span>
      <div className="lc-mh__pair">
        {sources.map((s) => (
          <div key={s.name}>
            {[
              { title: `Top ${s.name.toLowerCase()}`, list: s.top },
              { title: `Lowest-selling ${s.name.toLowerCase()}`, list: s.low },
            ].map(({ title, list }) => (
              <Fragment key={title}>
                <h4>{title}</h4>
                <ul className="lc-mh__meters">
                  {list.map((item) => (
                    <Meter key={item.name} label={item.name} amount={item.revenue} total={revenue} />
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
