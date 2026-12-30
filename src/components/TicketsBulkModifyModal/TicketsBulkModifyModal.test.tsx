import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BULK_MODIFY_FIELDS } from '../../data/ticketsDemo';
import { TicketsBulkModifyModal } from './TicketsBulkModifyModal';

const apply = () => screen.getByRole('button', { name: 'Apply Changes' });
const picker = () => screen.getByRole('button', { name: /^Select custom fields/ });
const star = () => screen.getByRole('button', { name: 'Mark Starred' });
const field = (name: string) => within(screen.getByRole('group', { name }));

const setup = () => {
  const onApply = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(<TicketsBulkModifyModal open onClose={onClose} selectedCount={2} customFields={BULK_MODIFY_FIELDS} onApply={onApply} />);
  const addField = async (name: string) => {
    await user.click(picker());
    await user.click(screen.getByRole('menuitem', { name }));
  };
  return { user, onApply, onClose, addField };
};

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
    await user.click(picker());
    await user.type(screen.getByRole('textbox', { name: 'Search options' }), 'prio');
    expect(screen.queryByRole('menuitem', { name: 'Destination' })).toBeNull();
    await user.click(screen.getByRole('menuitem', { name: 'Priority' }));
    expect(apply()).toBeDisabled();

    await user.selectOptions(field('Priority').getByRole('combobox'), 'High');
    await user.click(apply());
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ customFields: { priority: { path: ['high'], overwriteCurrent: false, overwriteEmpty: true } } }),
    );
  });

  it('keeps overwrite choices per field, and ignores a field set to overwrite nothing', async () => {
    const { user, onApply, addField } = setup();
    await addField('Destination');
    await addField('Priority');
    const priority = field('Priority');
    await user.selectOptions(priority.getByRole('combobox'), 'High');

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
    const { user, onApply, addField } = setup();
    await addField('Issue category');
    const levels = ['Issue category', 'Sub-category', 'Reason'].map((name) =>
      field('Issue category').getByRole<HTMLSelectElement>('combobox', { name }),
    );
    const enabled = () => levels.map((l) => !l.disabled);
    expect(enabled()).toEqual([true, false, false]);
    await user.selectOptions(levels[0], 'Product');
    expect(enabled()).toEqual([true, true, false]);
    await user.selectOptions(levels[1], 'Sizing');
    expect(enabled()).toEqual([true, true, true]);
    await user.selectOptions(levels[2], 'Too small');

    await user.selectOptions(levels[0], 'Account');
    expect(levels.map((l) => l.value)).toEqual(['account', '', '']);
    expect(enabled()).toEqual([true, true, false]);

    await user.click(apply());
    expect(onApply.mock.calls[0][0].customFields['issue-category'].path).toEqual(['account']);
  });

  it('offers a field once, and again after it is removed', async () => {
    const { user, addField } = setup();
    await addField('Destination');
    await user.click(picker());
    expect(screen.queryByRole('menuitem', { name: 'Destination' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Remove Destination' }));
    expect(screen.queryByRole('group', { name: 'Destination' })).toBeNull();
    expect(picker()).toHaveFocus();
    await user.click(picker());
    expect(screen.getByRole('menuitem', { name: 'Destination' })).toBeInTheDocument();
  });

  it('closes only the open dropdown on Escape', async () => {
    const { user, onClose } = setup();
    await user.click(picker());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
