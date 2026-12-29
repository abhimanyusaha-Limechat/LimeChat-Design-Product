import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CsatVariantPage } from './CsatVariantPage';
import { type InboxCsat } from './InboxCsatTab';
import { builtInContent, defaultLabels, type CsatVariant } from './csatVariants';

afterEach(cleanup);

it('keeps unsaved text after leaving, without undoing a switch-off made meanwhile', () => {
  const variant: CsatVariant = { id: 'v1', name: 'Hindi', on: true, fieldId: 'lang', optionId: 'hi', scale: '5', ...builtInContent('5') };
  const csat: InboxCsat = {
    ...builtInContent('5'),
    enabled: true,
    format: 'embedded',
    sendingType: 'automatic',
    ratingScale: '5',
    sendWhenAutoResolved: false,
    sendOutOfOffice: false,
    reminder: { enabled: false, message: '', delay: { days: 0, hours: 1, minutes: 0 } },
    labels: { '2': defaultLabels('2'), '3': defaultLabels('3'), '5': defaultLabels('5') },
    variants: [variant],
  };
  const onSave = vi.fn();
  const page = (current: CsatVariant) => (
    <CsatVariantPage
      inboxName="Inbox"
      channel="whatsapp"
      csat={{ ...csat, variants: [current] }}
      fields={[{ id: 'lang', name: 'Language', options: [{ id: 'hi', label: 'Hindi' }] }]}
      variant={current}
      draftKey="inbox/v1"
      onSave={onSave}
      onBack={() => {}}
      tabs={[]}
      onTabChange={() => {}}
    />
  );
  const first = render(page(variant));
  fireEvent.change(first.container.querySelector('input')!, { target: { value: 'Hindi evening' } });
  first.unmount();

  render(page({ ...variant, on: false }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Hindi evening', on: false }));
});
