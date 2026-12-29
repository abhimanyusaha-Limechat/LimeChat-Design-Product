import { Tooltip } from '../Tooltip';
import { planFee, ratio, returnPerRupee, rupees, type Period } from '../../data/marketingHomeDemo';

const perDay = (n: number) => `₹${(n / 1000).toFixed(1)}K`;

/** A column with its value on the cap. 24px keeps room for that value above the tallest one. */
function Column({ series, value, max }: { series: 'revenue' | 'spend'; value: number; max: number }) {
  return (
    <span className="lc-mh__column" data-series={series}>
      <span>{perDay(value)}</span>
      <i style={{ height: `calc((100% - 24px) * ${max > 0 ? value / max : 0})` }} />
    </span>
  );
}

/**
 * Sales above spend, one column per stretch of days. Daily averages, because the stretches
 * differ in length: as totals, a 3-day one would look like a crash. Two rows rather than two
 * axes on one plot, since sales are about ten times spend.
 */
export function SpendChart({ period }: { period: Period }) {
  const rows = period.weeks.map((w) => {
    const spend = w.charges + planFee(w.days);
    const perRupee = returnPerRupee(w.revenue, spend);
    return {
      ...w,
      spend,
      dailySales: w.revenue / w.days,
      dailySpend: spend / w.days,
      returned: perRupee === null ? '–' : ratio(perRupee),
    };
  });
  const maxSales = Math.max(...rows.map((r) => r.dailySales));
  const maxSpend = Math.max(...rows.map((r) => r.dailySpend));
  const actual = rows.filter((r) => !r.projected);
  const first = actual[0];
  const last = actual[actual.length - 1];

  return (
    <section className="lc-mh__card" aria-labelledby="lc-mh-chart-title" data-anchor="marketing-home-chart">
      <div>
        <h2 id="lc-mh-chart-title">Sales and spend per day</h2>
        {actual.length > 1 && (
          <p className="lc-mh__muted">
            Each ₹1 spent brought in {first.returned} in {first.label}, and {last.returned} in {last.label}.
          </p>
        )}
      </div>
      <div className="lc-mh__trend">
        <div className="lc-mh__trend-rows" aria-hidden="true">
          <span data-series="revenue">Sales</span>
          <span data-series="spend">Spend</span>
        </div>
        <ol>
          {rows.map((r) => {
            const heading = `${r.label}, ${r.days} days${r.projected ? ', projected' : ''}`;
            const lines = [
              `${rupees(r.revenue)} sales`,
              `${rupees(r.spend)} spend`,
              `${r.returned} in sales per ₹1`,
            ];
            return (
              <li key={r.label} data-projected={r.projected}>
                <Tooltip
                  openDelay={0}
                  label={
                    <span className="lc-mh__tip">
                      <span>{heading}</span>
                      {lines.map((line) => (
                        <strong key={line}>{line}</strong>
                      ))}
                    </span>
                  }
                >
                  <div className="lc-mh__trend-rows" role="img" tabIndex={0} aria-label={[heading, ...lines].join(', ')}>
                    <Column series="revenue" value={r.dailySales} max={maxSales} />
                    <Column series="spend" value={r.dailySpend} max={maxSpend} />
                    <span className="lc-mh__trend-label">
                      {r.label}
                      {r.projected && <span>projected</span>}
                    </span>
                  </div>
                </Tooltip>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="lc-mh__muted">Daily averages, plan fee included. Sales and spend are drawn to separate scales.</p>
      <details className="lc-mh__details">
        <summary>View totals as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Dates</th>
              <th scope="col">Sales</th>
              <th scope="col">Spend</th>
              <th scope="col">Sales per ₹1</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">
                  {r.label}
                  {r.projected && ' (projected)'}
                </th>
                <td>{rupees(r.revenue)}</td>
                <td>{rupees(r.spend)}</td>
                <td>{r.returned}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
