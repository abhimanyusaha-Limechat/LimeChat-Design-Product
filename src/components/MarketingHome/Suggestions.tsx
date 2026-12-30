import { Tooltip } from '../Tooltip';
import type { IconName } from '../iconPaths';
import { Icon } from '../icons';
import { rupees, type Suggestion } from '../../data/marketingHomeDemo';

interface SuggestionsProps {
  suggestions: Suggestion[];
  /** Month-end revenue at the current pace; null when there is none to show. */
  projected: number | null;
  onOpen: (item: Suggestion['opens']) => void;
}

/** The same icons the rail uses for these places. */
const ICONS: Record<Suggestion['opens'], IconName> = { 'automation-flows': 'share', segments: 'users', broadcast: 'speakerphone' };

export function Suggestions({ suggestions, projected, onOpen }: SuggestionsProps) {
  return (
    <section className="lc-mh__card lc-mh__grow" id="lc-mh-grow" aria-labelledby="lc-mh-grow-title" data-anchor="marketing-home-grow">
      <div className="lc-mh__grow-head">
        <h2 id="lc-mh-grow-title">Grow your revenue</h2>
        {projected !== null && (
          <p className="lc-mh__projection">
            On pace for about <strong>{rupees(projected)}</strong> this month at your current rate.
          </p>
        )}
      </div>
      {suggestions.length === 0 ? (
        <p className="lc-mh__suggestions lc-mh__muted">Nothing to suggest right now.</p>
      ) : (
        <ul className="lc-mh__suggestions">
          {suggestions.map((s) => (
            <li key={s.id} data-anchor="marketing-home-suggestion" data-anchor-key={s.id}>
              <span className="lc-mh__chip lc-mh__suggestion-icon" aria-hidden="true">
                <Icon name={ICONS[s.opens]} size={20} />
              </span>
              <div>
                <h3>{s.title}</h3>
                <p className="lc-mh__muted">About {rupees(s.cost)} in message charges</p>
              </div>
              <div className="lc-mh__estimate">
                <strong>
                  +{rupees(s.revenueLow)} – {rupees(s.revenueHigh)}
                </strong>
                <span className="lc-mh__muted">
                  Estimated sales
                  <Tooltip multiline label={s.how}>
                    <button type="button" className="lc-mh__info" aria-label={`How we estimated this: ${s.title}`}>
                      <Icon name="info-circle" size={14} />
                    </button>
                  </Tooltip>
                </span>
              </div>
              <button type="button" className="lc-mh__pill" onClick={() => onOpen(s.opens)}>
                {s.button}
                <Icon name="chevron-right" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
