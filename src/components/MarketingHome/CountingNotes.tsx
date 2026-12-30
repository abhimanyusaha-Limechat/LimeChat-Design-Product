import { Tooltip } from '../Tooltip';
import { Icon } from '../icons';

const NOTES = [
  'A sale counts when a customer buys within 24 hours of clicking your link.',
  'Spend is your plan fee for these days plus message charges, after refunds.',
  'The plan fee is not split between broadcasts and flows.',
  'Under “Where your sales came from”, every percentage is a share of all sales.',
];

/** The info icon that says what counts as a sale and as spend. */
export function CountingNotes() {
  return (
    <Tooltip
      multiline
      position="bottom-end"
      arrowPosition="side"
      label={
        <span className="lc-mh__tip lc-mh__tip--notes">
          {NOTES.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </span>
      }
    >
      <button type="button" className="lc-mh__info" aria-label="How we count this">
        <Icon name="info-circle" size={16} />
      </button>
    </Tooltip>
  );
}
