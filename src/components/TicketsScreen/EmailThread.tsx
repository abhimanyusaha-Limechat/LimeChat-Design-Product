/** An email ticket's conversation: its emails, private notes and activity lines, oldest first. */
import type { EmailThreadItem } from '../../data/ticketsDemo';
import { EmailMessage } from '../EmailMessage';
import { MessageBubble } from '../MessageBubble';
import './EmailThread.css';

export interface EmailThreadProps {
  items: EmailThreadItem[];
  /** Opens a ticket by its number, or undefined when that ticket can't be opened. */
  ticketLink: (ticketNumber: string) => (() => void) | undefined;
}

/** "#100246" as a link, or as text when the ticket can't be opened. */
function TicketNumber({ number, onOpen }: { number: string; onOpen?: () => void }) {
  return onOpen ? (
    <button type="button" className="lc-email-thread__link" onClick={onOpen}>#{number}</button>
  ) : (
    <>#{number}</>
  );
}

export function EmailThread({ items, ticketLink }: EmailThreadProps) {
  return items.map((item) => {
    if (item.kind === 'note')
      return (
        <MessageBubble
          key={item.id}
          side="agent"
          variant="note"
          time={item.time}
          note={
            item.ticketNumber
              ? { ticketId: item.ticketNumber, onViewTicket: ticketLink(item.ticketNumber) }
              : undefined
          }
        >
          {item.text}
        </MessageBubble>
      );

    if (item.kind === 'activity') {
      const [before, after] = item.ticketNumber ? item.text.split(`#${item.ticketNumber}`) : [item.text];
      return (
        <p key={item.id} className="lc-email-thread__activity">
          {before}
          {item.ticketNumber && <TicketNumber number={item.ticketNumber} onOpen={ticketLink(item.ticketNumber)} />}
          {after} <span className="lc-email-thread__time">{item.time}</span>
        </p>
      );
    }

    const { id, kind: _kind, mergedFrom, ...email } = item;
    return (
      <div key={id} className="lc-email-thread__email">
        {mergedFrom && (
          <p className="lc-email-thread__merged-from">
            Merged from <TicketNumber number={mergedFrom} onOpen={ticketLink(mergedFrom)} />
          </p>
        )}
        <EmailMessage
          {...email}
          onReply={() => alert(`Reply to: ${email.senderName}`)}
          onReplyToAll={() => alert(`Reply to all: ${email.senderName}`)}
          onForward={() => alert(`Forward: ${email.senderName}`)}
        />
      </div>
    );
  });
}
