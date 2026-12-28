/** Which tickets are merged into which, and what that changes on both. Pure; no React. */
import type { EmailThreadItem, TicketRowData } from '../../data/ticketsDemo';

/** Merges made on screen: merged ticket's id → main ticket's id. */
export type Merges = Record<string, string>;

const mergedInto = (ticket: TicketRowData, merges: Merges) => merges[ticket.id] ?? ticket.mergedInto;

/** The ticket `ticket` was merged into, following later merges of that one; undefined if it isn't merged. */
export function mainTicketOf(ticket: TicketRowData, tickets: TicketRowData[], merges: Merges): TicketRowData | undefined {
  const main = tickets.find((t) => t.id === mergedInto(ticket, merges));
  return main && (mainTicketOf(main, tickets, merges) ?? main);
}

export const isClosed = (ticket: TicketRowData, merges: Merges): boolean =>
  ticket.status === 'Closed' || mergedInto(ticket, merges) !== undefined;

/** The bot stays out of a regulator ticket, and of any ticket a regulator ticket was merged into. */
export const isAgentOnly = (ticket: TicketRowData, tickets: TicketRowData[], merges: Merges): boolean =>
  ticket.agentOnly === true || tickets.some((t) => t.agentOnly && mainTicketOf(t, tickets, merges)?.id === ticket.id);

/** The customer's other email tickets that `ticket` can be merged into. */
export function mergeCandidates(
  ticket: TicketRowData,
  tickets: TicketRowData[],
  merges: Merges,
  acrossInboxes: boolean,
): TicketRowData[] {
  return tickets.filter(
    (t) =>
      t.id !== ticket.id &&
      t.channel === 'email' &&
      t.user === ticket.user &&
      !isClosed(t, merges) &&
      (acrossInboxes || t.inbox === ticket.inbox),
  );
}

/** A ticket's emails, notes and activity, with what on-screen merges add to it. */
export function emailThread(
  ticket: TicketRowData,
  tickets: TicketRowData[],
  merges: Merges,
  threads: Record<string, EmailThreadItem[]>,
): EmailThreadItem[] {
  const own = threads[ticket.id] ?? [];
  const mergedHere = tickets.filter((t) => merges[t.id] && mainTicketOf(t, tickets, merges)?.id === ticket.id);
  const added = mergedHere.flatMap((t): EmailThreadItem[] => [
    { id: `merge-${t.id}`, kind: 'activity', text: `You merged ticket #${t.ticketId} into this one.`, time: 'Just now', ticketNumber: t.ticketId },
    ...(threads[t.id] ?? []).flatMap((item) =>
      item.kind ? [] : [{ ...item, id: `${t.id}-${item.id}`, mergedFrom: t.ticketId }],
    ),
  ]);
  const main = tickets.find((t) => t.id === merges[ticket.id]);
  return [
    ...own,
    ...added,
    ...(main
      ? [{ id: 'merged', kind: 'activity' as const, text: `You merged this ticket into #${main.ticketId} and closed it.`, time: 'Just now', ticketNumber: main.ticketId }]
      : []),
  ];
}
