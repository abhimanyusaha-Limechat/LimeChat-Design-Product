import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BULK_MODIFY_FIELDS } from '../../data/ticketsDemo';
import { TicketsBulkModifyModal } from './TicketsBulkModifyModal';

const setup = () => {
  const onApply = vi.fn();
  render(<TicketsBulkModifyModal open onClose={() => {}} selectedCount={2} customFields={BULK_MODIFY_FIELDS} onApply={onApply} />);
  return { user: userEvent.setup(), onApply };
};
const apply = () => screen.getByRole('button', { name: 'Apply Changes' });
const picker = () => screen.getByRole('textbox', { name: 'Select custom fields' });
const star = () => screen.getByRole('button', { name: 'Mark Starred' });

describe('TicketsBulkModifyModal', () => {
  it('applies only once something is changed, and Clear All undoes it', async () => {
    const { user, onApply } = setup();
    expect(apply()).toBeDisabled();

    await user.click(star());
    expect(star()).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(star()).toHaveAttribute('aria-pressed', 'false');
    expect(apply()).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: 'Send message' }), 'On its way');
    await user.click(apply());
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ note: 'On its way', markStarred: false }));
  });

  it('adds a custom field by search, fills it, and applies it', async () => {
    const { user, onApply } = setup();
    await user.type(picker(), 'prio');
    expect(screen.queryByRole('option', { name: 'Destination' })).toBeNull();
    await user.click(screen.getByRole('option', { name: 'Priority' }));
    expect(picker()).toHaveValue('');
    expect(apply()).toBeDisabled();

    await user.click(screen.getByRole('textbox', { name: 'Priority' }));
    await user.click(screen.getByRole('option', { name: 'High' }));
    await user.click(apply());
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ customFields: { priority: { path: ['high'], overwriteCurrent: false, overwriteEmpty: true } } }),
    );
  });

  it('keeps overwrite choices per field, and ignores a field set to overwrite nothing', async () => {
    const { user, onApply } = setup();
    for (const field of ['Destination', 'Priority']) {
      await user.click(picker());
      await user.click(screen.getByRole('option', { name: field }));
    }
    const priority = within(screen.getByRole('group', { name: 'Priority' }));
    await user.click(priority.getByRole('textbox'));
    await user.click(screen.getByRole('option', { name: 'High' }));

    await user.click(priority.getByRole('checkbox', { name: 'Overwrite if field is empty' }));
    expect(priority.getByRole('status')).toBeInTheDocument();
    expect(apply()).toBeDisabled();

    await user.click(priority.getByRole('checkbox', { name: 'Overwrite current data' }));
    await user.click(apply());
    expect(onApply.mock.calls[0][0].customFields).toEqual({
      destination: { path: [], overwriteCurrent: false, overwriteEmpty: true },
      priority: { path: ['high'], overwriteCurrent: true, overwriteEmpty: false },
    });
  });

  it('unlocks each level when the one above is filled, and locks deeper ones again when it changes', async () => {
    const { user, onApply } = setup();
    await user.click(picker());
    await user.click(screen.getByRole('option', { name: 'Issue category' }));
    const field = within(screen.getByRole('group', { name: 'Issue category' }));
    const levels = () => field.getAllByRole<HTMLInputElement>('textbox');
    const pick = async (level: number, option: string) => {
      await user.click(levels()[level]);
      await user.click(screen.getByRole('option', { name: option }));
    };
    const enabled = () => levels().map((l) => !l.disabled);
    expect(field.getByRole('textbox', { name: 'Sub-category' })).toBe(levels()[1]);
    expect(field.getByRole('textbox', { name: 'Reason' })).toBe(levels()[2]);
    expect(enabled()).toEqual([true, false, false]);
    await pick(0, 'Product');
    expect(enabled()).toEqual([true, true, false]);
    await pick(1, 'Sizing');
    expect(enabled()).toEqual([true, true, true]);
    await pick(2, 'Too small');

    await pick(0, 'Account');
    expect(levels().map((l) => l.value)).toEqual(['Account', '', '']);
    expect(enabled()).toEqual([true, true, false]);

    await user.click(apply());
    expect(onApply.mock.calls[0][0].customFields['issue-category'].path).toEqual(['account']);
  });

  it('offers a field once, and again after it is removed', async () => {
    const { user } = setup();
    await user.click(picker());
    await user.click(screen.getByRole('option', { name: 'Destination' }));
    await user.click(picker());
    expect(screen.queryByRole('option', { name: 'Destination' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Remove Destination' }));
    expect(screen.queryByRole('textbox', { name: 'Destination' })).toBeNull();
    expect(picker()).toHaveFocus();
    await user.click(picker());
    expect(screen.getByRole('option', { name: 'Destination' })).toBeInTheDocument();
  });
});
