import { Icon } from '../icons';
import { Tooltip } from '../Tooltip';
import { planFee, ratio, returnPerRupee, rupees, type Period } from '../../data/marketingHomeDemo';

/**
 * Sales for every ₹1 spent, one point per stretch of days. Sales and spend move together, so
 * charted on their own they both look flat; the return is what changes. A line, not bars,
 * because its axis does not start at zero. The rupee totals are in the tooltips and the table.
 */
export function ReturnChart({ period }: { period: Period }) {
  const rows = period.weeks.map((w) => {
    const spend = w.charges + planFee(w.days);
    // Every stretch carries some plan fee, so there is always spend to divide by.
    return { ...w, spend, returned: returnPerRupee(w.revenue, spend) ?? 0 };
  });
  // Projected stretches always come last.
  const actual = rows.filter((r) => !r.projected);
  const first = actual[0];
  const last = actual[actual.length - 1];

  // Whole rupees at both ends, so the gridlines land on round numbers.
  const returns = rows.map((r) => r.returned);
  const low = Math.floor(Math.min(...returns));
  const high = Math.max(Math.ceil(Math.max(...returns)), low + 1);
  const heightOf = (n: number) => (n - low) / (high - low);
  // One unit wide per stretch and 100 tall; each point sits mid-stretch.
  const points = rows.map((r, i) => `${i + 0.5},${100 - heightOf(r.returned) * 100}`);

  /** Where the line bends upwards its value goes underneath, so it never sits on the line. */
  const isBelow = (i: number) => 2 * returns[i] < (returns[i - 1] ?? returns[i]) + (returns[i + 1] ?? returns[i]);

  const from = ratio(first.returned);
  const to = ratio(last.returned);
  const trend =
    from === to
      ? `Steady at ${to} from ${first.label} to ${last.label}.`
      : `${last.returned > first.returned ? 'Up' : 'Down'} from ${from} in ${first.label} to ${to} in ${last.label}.`;

  return (
    <section className="lc-mh__card lc-mh__returns" data-section="projections" aria-labelledby="lc-mh-chart-title" data-anchor="marketing-home-chart">
      <div>
        <h2 id="lc-mh-chart-title">Sales for every ₹1 spent</h2>
        {actual.length > 1 && <p className="lc-mh__muted">{trend}</p>}
      </div>
      <div className="lc-mh__trend">
        <div className="lc-mh__axis" aria-hidden="true">
          {[high, (high + low) / 2, low].map((n) => (
            <span key={n}>{ratio(n)}</span>
          ))}
        </div>
        <div className="lc-mh__plot-scroll">
          <div className="lc-mh__plot">
            <svg viewBox={`0 0 ${rows.length} 100`} preserveAspectRatio="none" aria-hidden="true">
              {[0, 50, 100].map((y) => (
                <line key={y} x1={0} x2={rows.length} y1={y} y2={y} vectorEffect="non-scaling-stroke" />
              ))}
              <polyline points={points.slice(0, actual.length).join(' ')} vectorEffect="non-scaling-stroke" />
              <polyline
                data-projected="true"
                points={points.slice(actual.length - 1).join(' ')}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <ol>
              {rows.map((r, i) => {
                const heading = `${r.label}, ${r.days} days${r.projected ? ', projected' : ''}`;
                const lines = [
                  `${ratio(r.returned)} in sales per ₹1`,
                  `${rupees(r.revenue)} sales`,
                  `${rupees(r.spend)} spend`,
                ];
                return (
                  <li key={r.label} data-projected={r.projected} data-latest={r === last}>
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
                      <div role="img" tabIndex={0} aria-label={[heading, ...lines].join(', ')}>
                        <span
                          className="lc-mh__point"
                          data-below={isBelow(i)}
                          style={{ bottom: `calc(var(--below) + var(--plot) * ${heightOf(r.returned)})` }}
                        >
                          <span>{ratio(r.returned)}</span>
                        </span>
                        {r.label}
                        {r.projected && <span>projected</span>}
                      </div>
                    </Tooltip>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
      <details className="lc-mh__details">
        <summary className="lc-mh__info" aria-label="View sales and spend as a table" title="View sales and spend as a table">
          <Icon name="info-circle" size={16} />
        </summary>
        <div className="lc-mh__details-panel">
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
                  <td>{ratio(r.returned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
