import { describe, expect, it } from 'vitest';
import type { TicketRowData } from '../../data/ticketsDemo';
import { DEFAULT_FILTERS, ageInMinutes, matchesFilters, parseTicketIds, sortTickets, type TicketFilters } from './ticketFilters';

const ticket = (changes: Partial<TicketRowData> = {}): TicketRowData => ({
  id: 't', ticketId: '100', channel: 'email', user: 'Asha', timestamp: '2 hours ago', message: 'Hi', ...changes,
});
const matches = (filters: Partial<TicketFilters>, t = ticket(), facts = {}) =>
  matchesFilters(t, { closed: false, agentOnly: false, tags: [], ...facts }, { ...DEFAULT_FILTERS, ...filters });

describe('matchesFilters', () => {
  it('keeps recent open tickets by default', () => {
    expect(matches({})).toBe(true);
    expect(matches({}, ticket(), { closed: true })).toBe(false);
    expect(matches({}, ticket({ timestamp: '3 weeks ago' }))).toBe(false);
    expect(matches({ dateRange: 'Last 30 days' }, ticket({ timestamp: '3 weeks ago' }))).toBe(true);
  });

  it('finds closed tickets, and none for a status no ticket has', () => {
    expect(matches({ status: 'Closed' }, ticket(), { closed: true })).toBe(true);
    expect(matches({ status: 'Waiting' })).toBe(false);
  });

  it('filters by who has the ticket', () => {
    expect(matches({ ownership: 'Unassigned' })).toBe(true);
    expect(matches({ ownership: 'Assigned to me' }, ticket({ assignee: 'You' }))).toBe(true);
    expect(matches({ agents: ['Jane', 'Marcus'] }, ticket({ assignee: 'Jane' }))).toBe(true);
    expect(matches({ agents: ['Jane'] })).toBe(false);
    expect(matches({ agents: ['Unassigned'] })).toBe(true);
  });

  it('matches any inbox an email reached', () => {
    const t = ticket({ inbox: 'Summit Cycles', receivedVia: ['Lantern Books'] });
    expect(matches({ inboxes: ['Lantern Books'] }, t)).toBe(true);
    expect(matches({ inboxes: ['Rivermill Bakery'] }, t)).toBe(false);
  });

  it('needs every one of the other filters, and any one tag or channel', () => {
    expect(matches({ others: ['Unread', 'New'] }, ticket({ unreadCount: 1 }))).toBe(false);
    expect(matches({ others: ['Unread', 'New'] }, ticket({ unreadCount: 1, isNew: true }))).toBe(true);
    expect(matches({ tags: ['vip', 'refund'], channels: ['email', 'sms'] }, ticket(), { tags: ['refund'] })).toBe(true);
  });

  it('keeps only uploaded ticket numbers', () => {
    expect(matches({ csv: { fileName: 'a.csv', ids: new Set(['100']) } })).toBe(true);
    expect(matches({ csv: { fileName: 'a.csv', ids: new Set(['1']) } })).toBe(false);
  });
});

it('reads relative timestamps', () => {
  expect(['Just now', '4 minutes ago', '1 hour ago', '2 days ago', '3 weeks ago'].map(ageInMinutes)).toEqual([0, 4, 60, 2880, 30240]);
});

it('sorts by creation and by activity', () => {
  const list = [ticket({ ticketId: '1', timestamp: '1 hour ago' }), ticket({ ticketId: '2', timestamp: '1 day ago' })];
  const ids = (sort: Parameters<typeof sortTickets>[1]) => sortTickets(list, sort).map((t) => t.ticketId);
  expect(ids('Newly created')).toEqual(['2', '1']);
  expect(ids('Newest activity')).toEqual(['1', '2']);
});

it('reads ticket numbers out of a CSV', () => {
  expect(parseTicketIds('Ticket ID,Name\r\n100230,John\n"100231",Asha\n#100230,John')).toEqual(new Set(['100230', '100231']));
  expect(parseTicketIds('name,city\nJohn,Pune').size).toBe(0);
});
