import { Tooltip } from '../Tooltip';
import type { IconName } from '../iconPaths';
import { Icon } from '../icons';
import { shortRupees, type Suggestion } from '../../data/marketingHomeDemo';
import { ActionRow } from './ActionRow';

interface SuggestionsProps {
  suggestions: Suggestion[];
  onOpen: (item: Suggestion['opens']) => void;
}

/** By what the suggestion does: flows keep the rail's icon; the two that send a message show a signal. */
const ICONS: Record<Suggestion['opens'], IconName> = { 'automation-flows': 'share', segments: 'broadcast', broadcast: 'broadcast' };

export function Suggestions({ suggestions, onOpen }: SuggestionsProps) {
  return (
    <section className="lc-mh__card lc-mh__grow" id="lc-mh-grow" aria-labelledby="lc-mh-grow-title" data-anchor="marketing-home-grow">
      <div className="lc-mh__grow-head">
        <h2 id="lc-mh-grow-title">We found ways to increase your revenue</h2>
        {suggestions.length > 0 && (
          // Placeholder, like Add funds: there is no longer list to open yet.
          <button type="button" className="lc-mh__pill lc-mh__more" onClick={() => alert('See more suggestions')}>
            See more suggestions
            <Icon name="arrow-right" size={14} />
          </button>
        )}
      </div>
      {suggestions.length === 0 ? (
        <p className="lc-mh__actions lc-mh__muted">Nothing to suggest right now.</p>
      ) : (
        <ul className="lc-mh__actions">
          {suggestions.map((s) => (
            <ActionRow
              key={s.id}
              data-anchor="marketing-home-suggestion"
              data-anchor-key={s.id}
              icon={ICONS[s.opens]}
              title={s.title}
              note={`About ${shortRupees(s.cost)} in message charges`}
              label={s.button}
              onAct={() => onOpen(s.opens)}
            >
              <div className="lc-mh__estimate">
                <strong>
                  {shortRupees(s.revenueLow)} – {shortRupees(s.revenueHigh)}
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
            </ActionRow>
          ))}
        </ul>
      )}
    </section>
  );
}
