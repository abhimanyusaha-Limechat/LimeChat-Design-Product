import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TICKETS } from '../../data/ticketsDemo';
import { TicketsScreen, ticketMatches } from './TicketsScreen';

// jsdom has no ResizeObserver; the details panel and conversation only use it to re-measure.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const rowIds = () => [...document.querySelectorAll('[data-anchor="ticket-row"]')].map((r) => r.getAttribute('data-anchor-key'));
const row = (id: string) => document.querySelector<HTMLElement>(`[data-anchor="ticket-row"][data-anchor-key="${id}"]`)!;
const composer = () => screen.getByRole('textbox', { name: /Type a message/ });
const assignee = () => document.querySelector('.lc-tdp__assignee-trigger-value');
const detailsTab = (name: string) => within(screen.getAllByRole('tablist').slice(-1)[0]).getByRole('tab', { name });

describe('ticketMatches', () => {
  const ticket = TICKETS[0];
  it.each(['', '  ', ticket.user.toUpperCase(), 'still on its way', ticket.ticketId])('matches %j', (q) => {
    expect(ticketMatches(ticket, q)).toBe(true);
  });
  it('rejects a search found nowhere on the ticket', () => {
    expect(ticketMatches(ticket, 'lavender')).toBe(false);
  });
});

describe('TicketsScreen', () => {
  it('opens a ticket into the URL as a new history entry', async () => {
    const user = userEvent.setup();
    render(<TicketsScreen />);
    const before = history.length;
    await user.click(row('t-6'));
    expect(location.hash).toBe('#/helpdesk/tickets?ticket=t-6');
    expect(row('t-6')).toHaveAttribute('data-selected', 'true');
    expect(history.length).toBe(before + 1);
  });

  it('opens the ticket in the URL', () => {
    history.replaceState(null, '', '#/helpdesk/tickets?ticket=t-7');
    render(<TicketsScreen />);
    expect(row('t-7')).toHaveAttribute('data-selected', 'true');
    expect(row('t-1')).not.toHaveAttribute('data-selected');
  });

  it('starts a fresh Ticket session when the ticket changes, but keeps the details tab', async () => {
    const user = userEvent.setup();
    render(<TicketsScreen />);
    await user.type(composer(), 'Draft for John');
    await user.click(detailsTab('Orders'));

    await user.click(row('t-6'));
    expect(composer()).toHaveValue('');
    expect(detailsTab('Orders')).toHaveAttribute('aria-selected', 'true');

    await user.click(row('t-1'));
    expect(composer()).toHaveValue('');
  });

  it('starts the assignee from the ticket', async () => {
    const user = userEvent.setup();
    render(<TicketsScreen />);
    await user.click(detailsTab('Overview'));
    expect(assignee()).toHaveTextContent('Jane');
    await user.click(row('t-5')); // no assignee
    expect(assignee()).toHaveTextContent('Unassigned');
  });

  it('narrows the list by search and keeps the open conversation', async () => {
    const user = userEvent.setup();
    render(<TicketsScreen />);
    await user.type(screen.getByPlaceholderText('Search in Tickets'), 'refund');
    expect(rowIds()).toEqual(['t-3']);
    expect(composer()).toBeInTheDocument(); // t-1 (WhatsApp) is still open
    expect(location.hash).not.toContain('ticket=');
  });

  it('starts selecting from a row checkbox without opening the ticket, and stops when none are left', async () => {
    const user = userEvent.setup();
    history.replaceState(null, '', '#/helpdesk/tickets?ticket=t-1');
    render(<TicketsScreen />);
    const checkbox = (id: string) => within(row(id)).getByRole('checkbox');
    const count = () => document.querySelector('.lc-tickets-section__selection-count');
    expect(count()).toBeNull();

    await user.click(checkbox('t-6'));
    await user.click(checkbox('t-7'));
    expect(checkbox('t-6')).toBeChecked();
    expect(count()).toHaveTextContent('2');
    expect(row('t-1')).toHaveAttribute('data-selected', 'true');

    await user.click(checkbox('t-6'));
    await user.click(checkbox('t-7'));
    expect(count()).toBeNull();
  });

  it('selects only the visible tickets', async () => {
    const user = userEvent.setup();
    render(<TicketsScreen />);
    await user.type(screen.getByPlaceholderText('Search in Tickets'), 'aditi');
    expect(rowIds()).toEqual(['t-3', 't-4']);
    await user.click(within(row('t-3')).getByRole('button', { name: 'More actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Select all' }));
    expect(screen.getByText('Select All').querySelector('.lc-tickets-section__selection-count')).toHaveTextContent('2');
  });
});

describe('advanced conversation filters', () => {
  const openFilters = async () => {
    const user = userEvent.setup();
    render(<TicketsScreen />);
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Advanced Conversation Filters' }));
    const pick = async (filter: RegExp, option: string) => {
      await user.click(dialog.getByRole('button', { name: filter }));
      await user.click(within(screen.getByRole('menu')).getByText(option));
    };
    const results = () => dialog.getAllByRole('listitem');
    return { user, dialog, pick, results };
  };
  const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  it('previews the matches, and narrows the list once applied', async () => {
    const { user, dialog, pick, results } = await openFilters();
    const everything = rowIds();
    await pick(/^Agents:/, 'Jane');
    expect(dialog.getByRole('button', { name: 'Agents: Jane' })).toBeInTheDocument();
    results().forEach((result) => expect(result).toHaveTextContent('Jane'));
    expect(rowIds()).toEqual(everything);

    const count = results().length;
    await user.click(dialog.getByRole('button', { name: 'Apply Filter' }));
    await closed();
    expect(rowIds()).toHaveLength(count);
    expect(count).toBeLessThan(everything.length);
  });

  it('forgets unapplied changes when closed', async () => {
    const { user, dialog, pick } = await openFilters();
    const everything = rowIds();
    await pick(/^Assignment:/, 'Unassigned');
    await user.click(dialog.getAllByRole('button')[0]); // the close button in the header
    await closed();
    expect(rowIds()).toEqual(everything);
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    expect(await screen.findByRole('button', { name: 'Assignment: All' })).toBeInTheDocument();
  });

  it('filters by an uploaded CSV, explains one without IDs, and resets', async () => {
    const { user, dialog, results } = await openFilters();
    const all = results().length;
    const upload = (text: string) => user.upload(dialog.getByLabelText('CSV of ticket IDs'), new File([text], 'ids.csv', { type: 'text/csv' }));

    await upload('name\nJohn');
    expect(await dialog.findByRole('alert')).toHaveTextContent('No ticket IDs found in ids.csv.');
    expect(results()).toHaveLength(all);

    await upload('id\n100231\n100235');
    expect(await dialog.findByText('ids.csv (2)')).toBeInTheDocument();
    expect(results()).toHaveLength(2);
    expect(dialog.queryByRole('alert')).toBeNull();

    await upload('name\nJohn');
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Reset all' }));
    expect(results()).toHaveLength(all);
    expect(dialog.queryByRole('alert')).toBeNull();
  });

  it('closes only the dropdown on Escape, keeping what was picked', async () => {
    const { user, dialog, pick } = await openFilters();
    const search = () => screen.queryByRole('textbox', { name: 'Search inboxes' });
    await pick(/^Inboxes:/, 'Northstar Insurance');
    await user.type(search()!, 'north{Escape}');
    await waitFor(() => expect(search()).toBeNull());
    expect(dialog.getByRole('button', { name: 'Inboxes: Northstar Insurance' })).toBeInTheDocument();
  });

  it('says so when nothing matches', async () => {
    const { dialog, pick } = await openFilters();
    await pick(/^Agents:/, 'You');
    await pick(/^Assignment:/, 'Unassigned');
    expect(dialog.getByText('No tickets match these filters.')).toBeInTheDocument();
  });
});
