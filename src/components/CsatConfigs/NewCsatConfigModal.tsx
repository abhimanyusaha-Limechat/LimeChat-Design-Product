/** "+ Configuration": the type is chosen here, once, before the configuration's page opens. */
import { Icon } from '../icons';
import { Modal } from '../Modal';
import { TYPE_ICON, TYPE_LABEL, type CsatConfigType } from './csatConfigs';
import '../InboxSettings/InboxSettings.css';

const CHOICES: Record<CsatConfigType, string> = {
  inbox: 'For the conversations that arrive in particular inboxes.',
  agent: 'For the conversations particular agents handle, in any inbox.',
  bot: 'For the conversations particular bots resolve.',
};

export function NewCsatConfigModal({
  open,
  onClose,
  onChoose,
}: {
  open: boolean;
  onClose: () => void;
  onChoose: (type: CsatConfigType) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="New CSAT configuration" description="Choose what it is for. This can't be changed later.">
      <div className="lc-inbs__choices">
        {(Object.keys(CHOICES) as CsatConfigType[]).map((type) => (
          <button key={type} type="button" className="lc-inbs__choice" onClick={() => onChoose(type)}>
            <Icon name={TYPE_ICON[type]} aria-hidden="true" />
            <span className="lc-inbs__choice-text">
              <span className="lc-inbs__choice-label">{TYPE_LABEL[type]}</span>
              <span className="lc-inbs__choice-desc">{CHOICES[type]}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
