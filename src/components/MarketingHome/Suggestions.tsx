import { Button } from '../Button';
import { Icon } from '../icons';
import type { IconName } from '../iconPaths';
import { rupees, shortRupees, type Suggestion } from '../../data/marketingHomeDemo';

const ICONS: Record<Suggestion['opens'], IconName> = {
  'automation-flows': 'share',
  segments: 'users',
  broadcast: 'speakerphone',
};

interface SuggestionsProps {
  suggestions: Suggestion[];
  /** Month-end revenue at the current pace; null when there is none to show. */
  projected: number | null;
  onOpen: (item: Suggestion['opens']) => void;
}

export function Suggestions({ suggestions, projected, onOpen }: SuggestionsProps) {
  return (
    <section className="lc-mh__card lc-mh__grow" id="lc-mh-grow" aria-labelledby="lc-mh-grow-title" data-anchor="marketing-home-grow">
      <div className="lc-mh__card-head">
        <h2 id="lc-mh-grow-title">Grow your revenue</h2>
      </div>
      {projected !== null && (
        <p className="lc-mh__projection">
          On pace for about <strong>{shortRupees(projected)}</strong> this month at your current rate.
        </p>
      )}
      {suggestions.length === 0 ? (
        <p className="lc-mh__muted">Nothing to suggest right now.</p>
      ) : (
        <ul className="lc-mh__suggestions">
          {suggestions.map((s) => (
            <li key={s.id} data-anchor="marketing-home-suggestion" data-anchor-key={s.id}>
              <span className="lc-mh__chip" aria-hidden="true">
                <Icon name={ICONS[s.opens]} size={20} />
              </span>
              <div>
                <h3>{s.title}</h3>
                <p className="lc-mh__muted">About {rupees(s.cost)} in message charges</p>
                <details className="lc-mh__details">
                  <summary>How we estimated this</summary>
                  <p>{s.how}</p>
                </details>
              </div>
              <p className="lc-mh__estimate">
                <strong>
                  +{shortRupees(s.revenueLow)} – {shortRupees(s.revenueHigh)}
                </strong>
                <span className="lc-mh__muted">estimated sales</span>
              </p>
              <Button variant="outline" onClick={() => onOpen(s.opens)}>
                {s.button}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
