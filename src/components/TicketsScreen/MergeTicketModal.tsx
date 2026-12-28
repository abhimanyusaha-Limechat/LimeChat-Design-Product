/** Pick which of the customer's other tickets the open one is merged into. */
import { useState } from 'react';
import { Button, Modal } from 'arceus';
import type { TicketRowData } from '../../data/ticketsDemo';
import './MergeTicketModal.css';

export interface MergeTicketModalProps {
  ticket: TicketRowData;
  candidates: TicketRowData[];
  /** Whether `candidates` covers every email inbox or only the ticket's own. */
  acrossInboxes: boolean;
  onClose: () => void;
  onMerge: (mainTicketId: string) => void;
}

/** Mounted while open, so every opening starts with nothing picked. */
export function MergeTicketModal({ ticket, candidates, acrossInboxes, onClose, onMerge }: MergeTicketModalProps) {
  const [mainId, setMainId] = useState('');
  const main = candidates.find((t) => t.id === mainId);
  const where = acrossInboxes ? 'in any email inbox' : `in ${ticket.inbox}`;

  return (
    <Modal centered opened onClose={onClose} title={`Merge ticket #${ticket.ticketId}`} size={520}>
      {candidates.length === 0 ? (
        <p className="lc-merge__text">{ticket.user} has no other open tickets {where} to merge this one into.</p>
      ) : (
        <>
          <p className="lc-merge__text">
            Pick the ticket to keep. This one is closed, and its emails are added there. A merge can't be undone.
          </p>
          <div className="lc-merge__list" role="radiogroup" aria-label={`${ticket.user}'s tickets ${where}`}>
            {candidates.map((t) => (
              <label key={t.id} className="lc-merge__option">
                <input type="radio" name="main-ticket" checked={t.id === mainId} onChange={() => setMainId(t.id)} />
                <span className="lc-merge__details">
                  <span className="lc-merge__subject">#{t.ticketId} {t.subject ?? t.message}</span>
                  <span className="lc-merge__meta">{[t.inbox, t.status ?? 'Open', t.timestamp].filter(Boolean).join(' · ')}</span>
                </span>
              </label>
            ))}
          </div>
        </>
      )}
      <Modal.Footer>
        <Button variant="default" color="gray" size="sm" onClick={onClose}>
          {candidates.length === 0 ? 'Close' : 'Cancel'}
        </Button>
        {candidates.length > 0 && (
          <Button size="sm" disabled={!main} onClick={() => main && onMerge(main.id)}>
            {main ? `Merge into #${main.ticketId}` : 'Merge'}
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
