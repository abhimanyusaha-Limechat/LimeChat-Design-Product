import { describe, expect, it } from 'vitest';
import type { EmailThreadItem, TicketRowData } from '../../data/ticketsDemo';
import { emailThread, isAgentOnly, isClosed, mainTicketOf, mergeCandidates } from './mergedTickets';

const ticket = (id: string, patch: Partial<TicketRowData> = {}): TicketRowData => ({
  id, ticketId: `10${id}`, channel: 'email', user: 'Meera', inbox: 'A', timestamp: '', message: '', ...patch,
});
const a = ticket('a');
const b = ticket('b', { inbox: 'B' });
const c = ticket('c', { agentOnly: true });
const all = [a, b, c, ticket('old', { status: 'Closed' }), ticket('other', { user: 'Dev' }), ticket('chat', { channel: 'whatsapp' })];

describe('merged tickets', () => {
  it('offers the same customer’s live email tickets, in every inbox or only this one', () => {
    expect(mergeCandidates(a, all, {}, true).map((t) => t.id)).toEqual(['b', 'c']);
    expect(mergeCandidates(a, all, {}, false).map((t) => t.id)).toEqual(['c']);
    expect(mergeCandidates(a, all, { c: 'b' }, true).map((t) => t.id)).toEqual(['b']);
  });

  it('follows a merge of a merge to the last main ticket', () => {
    const merges = { a: 'b', b: 'c' };
    expect(mainTicketOf(a, all, merges)?.id).toBe('c');
    expect(mainTicketOf(c, all, merges)).toBeUndefined();
    expect([a, b, c].map((t) => isClosed(t, merges))).toEqual([true, true, false]);
  });

  it('makes the main ticket agent only when a regulator ticket is merged into it', () => {
    expect(isAgentOnly(a, all, {})).toBe(false);
    expect(isAgentOnly(a, all, { c: 'a' })).toBe(true);
  });

  it('adds the emails to the main ticket and an activity line to both', () => {
    const threads: Record<string, EmailThreadItem[]> = {
      a: [{ id: 'e-1', senderName: 'Meera', senderEmail: 'm@example.com', date: '' }, { id: 'n-1', kind: 'note', text: 'Private', time: '' }],
      b: [],
    };
    expect(emailThread(b, all, { a: 'b' }, threads)).toMatchObject([{ kind: 'activity' }, { senderName: 'Meera', mergedFrom: '10a' }]);
    expect(emailThread(a, all, { a: 'b' }, threads).slice(-1)).toMatchObject([{ kind: 'activity', ticketNumber: '10b' }]);
  });
});
