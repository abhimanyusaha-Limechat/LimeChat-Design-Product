/** Where the money went in, and where the sales came from. */
import { ratio, returnPerRupee, rupees, totalsOf, type Period } from '../../data/marketingHomeDemo';

const share = (amount: number, total: number) => (total > 0 ? (amount / total) * 100 : 0);

/** The track is the whole, so bars compare across every list that has the same total. */
function Bar({ percent }: { percent: number }) {
  return (
    <span className="lc-mh__meter" aria-hidden="true">
      <i style={{ width: `${percent}%` }} />
    </span>
  );
}

function Meter({ label, amount, total }: { label: string; amount: number; total: number }) {
  const percent = share(amount, total);
  return (
    <li>
      <span>{label}</span>
      <span className="lc-mh__meter-value">
        <strong>{rupees(amount)}</strong> {Math.round(percent)}%
      </span>
      <Bar percent={percent} />
    </li>
  );
}

export function SpendSplit({ period }: { period: Period }) {
  const { spend, fee } = totalsOf(period);
  const rows = [
    { label: `Plan fee (${period.days} days)`, amount: fee },
    ...period.charges.map((c) => ({ label: `${c.category} messages`, amount: c.amount })),
  ]
    .filter((r) => r.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  return (
    <section className="lc-mh__card" aria-labelledby="lc-mh-spend" data-anchor="marketing-home-spend">
      <h2 id="lc-mh-spend">Where your spend went</h2>
      <p className="lc-mh__total">{rupees(spend)}</p>
      <ul className="lc-mh__meters" data-series="spend">
        {rows.map((r) => (
          <Meter key={r.label} {...r} total={spend} />
        ))}
      </ul>
      <p className="lc-mh__muted">Message charges are after refunds.</p>
    </section>
  );
}

export function Sources({ period }: { period: Period }) {
  const { revenue } = totalsOf(period);
  return (
    <section className="lc-mh__card" aria-labelledby="lc-mh-sources" data-anchor="marketing-home-sources">
      <div>
        <h2 id="lc-mh-sources">Where your sales came from</h2>
        <p className="lc-mh__muted">Every bar is a share of all {rupees(revenue)} in sales.</p>
      </div>
      <div className="lc-mh__pair" data-series="revenue">
        {period.sources.map((s) => {
          const perRupee = returnPerRupee(s.revenue, s.cost);
          const percent = share(s.revenue, revenue);
          return (
            <div key={s.name}>
              <h3>{s.name}</h3>
              <p className="lc-mh__total">
                {rupees(s.revenue)} <span>{Math.round(percent)}% of sales</span>
              </p>
              <Bar percent={percent} />
              <p className="lc-mh__muted">
                {rupees(s.cost)} message cost
                {perRupee !== null && `, ${ratio(perRupee)} in sales per ₹1 of it`}
              </p>
              <h4>Top {s.name.toLowerCase()}</h4>
              <ul className="lc-mh__meters">
                {s.top.map((t) => (
                  <Meter key={t.name} label={t.name} amount={t.revenue} total={revenue} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="lc-mh__muted">The plan fee is not split between them.</p>
    </section>
  );
}
