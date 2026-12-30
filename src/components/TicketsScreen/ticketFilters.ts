/** What the Advanced Conversation Filters can narrow the ticket list by. Pure; no React. */
import type { TicketRowData } from '../../data/ticketsDemo';
import type { TicketChannel } from '../TicketListItem';
import type { TicketsSortOption } from '../TicketsSection';

export const OWNERSHIP_OPTIONS = ['All', 'Assigned to me', 'Unassigned'] as const;
export const OTHER_OPTIONS = ['Unread', 'New', 'Agent only'] as const;

const DAY = 24 * 60;
/** Longest time since the last activity, in minutes. */
const DATE_RANGES = {
  'Last 24 hours': DAY - 1,
  'Last 7 days': 7 * DAY,
  'Last 30 days': 30 * DAY,
  'All time': Infinity,
};
export type DateRange = keyof typeof DATE_RANGES;
export const DATE_RANGE_OPTIONS = Object.keys(DATE_RANGES) as DateRange[];

export interface TicketFilters {
  /** Ticket numbers from an uploaded file. */
  csv: { fileName: string; ids: ReadonlySet<string> } | null;
  ownership: (typeof OWNERSHIP_OPTIONS)[number];
  status: string;
  dateRange: DateRange;
  // An empty list doesn't narrow anything; several choices in one list match any of them,
  // except `others`, where a ticket has to match them all.
  inboxes: string[];
  agents: string[];
  others: (typeof OTHER_OPTIONS)[number][];
  channels: TicketChannel[];
  tags: string[];
}

export const DEFAULT_FILTERS: TicketFilters = {
  csv: null,
  ownership: 'All',
  status: 'Open',
  dateRange: 'Last 7 days',
  inboxes: [],
  agents: [],
  others: [],
  channels: [],
  tags: [],
};

/** What on-screen changes, such as merges and edited tags, make of a ticket. */
export interface TicketFacts {
  closed: boolean;
  agentOnly: boolean;
  tags: string[];
}

/** Minutes since a relative timestamp such as "4 minutes ago"; 0 for "Just now". */
export function ageInMinutes(timestamp: string): number {
  const [, count, unit] = /(\d+) (minute|hour|day|week)/.exec(timestamp) ?? [];
  if (!unit) return 0;
  return Number(count) * { minute: 1, hour: 60, day: DAY, week: 7 * DAY }[unit as 'minute' | 'hour' | 'day' | 'week'];
}

const anyOf = <T>(chosen: T[], actual: T[]) => chosen.length === 0 || actual.some((value) => chosen.includes(value));

export function matchesFilters(ticket: TicketRowData, facts: TicketFacts, filters: TicketFilters): boolean {
  const is = { Unread: (ticket.unreadCount ?? 0) > 0, New: ticket.isNew === true, 'Agent only': facts.agentOnly };
  const owned = { All: true, 'Assigned to me': ticket.assignee === 'You', Unassigned: ticket.assignee === undefined };
  return (
    (filters.csv === null || filters.csv.ids.has(ticket.ticketId)) &&
    owned[filters.ownership] &&
    filters.status === (facts.closed ? 'Closed' : 'Open') &&
    ageInMinutes(ticket.timestamp) <= DATE_RANGES[filters.dateRange] &&
    anyOf(filters.inboxes, [...(ticket.inbox ? [ticket.inbox] : []), ...(ticket.receivedVia ?? [])]) &&
    anyOf(filters.agents, [ticket.assignee ?? 'Unassigned']) &&
    filters.others.every((other) => is[other]) &&
    anyOf(filters.channels, [ticket.channel]) &&
    anyOf(filters.tags, facts.tags)
  );
}

/** Ticket numbers count up, so they stand in for the creation date. */
export function sortTickets(tickets: TicketRowData[], sort: TicketsSortOption): TicketRowData[] {
  const created = (t: TicketRowData) => Number(t.ticketId);
  const age = (t: TicketRowData) => ageInMinutes(t.timestamp);
  const compare: Record<TicketsSortOption, (a: TicketRowData, b: TicketRowData) => number> = {
    'Newly created': (a, b) => created(b) - created(a),
    'Oldest created': (a, b) => created(a) - created(b),
    'Newest activity': (a, b) => age(a) - age(b),
    'Oldest activity': (a, b) => age(b) - age(a),
  };
  return [...tickets].sort(compare[sort]);
}

/** The ticket numbers in a CSV, whichever column they're in. Headers and other text are skipped. */
export function parseTicketIds(csv: string): Set<string> {
  const cells = csv.split(/[\r\n,;]+/).map((cell) => cell.trim().replace(/^["'#]+|["']+$/g, ''));
  return new Set(cells.filter((cell) => /^\d+$/.test(cell)));
}

/** "All inboxes", the one chosen, or "3 inboxes". */
export const summarize = (chosen: string[], none: string, plural: string) =>
  chosen.length === 0 ? none : chosen.length === 1 ? chosen[0] : `${chosen.length} ${plural}`;
