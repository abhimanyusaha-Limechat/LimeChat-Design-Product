import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { EmailFlags } from '../../data/emailDemo';
import type { EmailSection } from '../../hooks/navigationHash';
import { EmailSettings, EmailSettingsActions, useEmailSettings } from '.';

function Harness({ section: initial = 'intake', rule = '', flags = { intake: true, autoMerge: true } }: { section?: EmailSection; rule?: string; flags?: EmailFlags }) {
  const state = useEmailSettings();
  const [at, setAt] = useState<{ section: EmailSection; ruleKey: string }>({ section: initial, ruleKey: rule });
  const props = {
    state,
    ...at,
    onSectionChange: (section: EmailSection) => setAt({ section, ruleKey: '' }),
    onRuleOpen: (ruleKey: string) => setAt({ section: 'auto-merge', ruleKey }),
  };
  return (
    <>
      <EmailSettingsActions {...props} savingIntake={false} onIntakeSaved={() => {}} />
      <EmailSettings {...props} flags={flags} />
      {/* Stands in for browser Back, which leaves a form without Cancel. */}
      <button type="button" onClick={() => setAt({ section: 'auto-merge', ruleKey: '' })}>Browser back</button>
    </>
  );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const handles = () => screen.getAllByRole('button', { name: /^Reorder / }).map((b) => b.getAttribute('aria-label')?.split(',')[0]);

describe('Email settings tabs', () => {
  it('shows both tabs, or none when the account has one feature', () => {
    const { unmount } = render(<Harness />);
    const sections = within(screen.getByRole('radiogroup', { name: 'Email settings' }));
    expect(sections.getAllByRole('radio')).toHaveLength(2);
    expect(sections.getByRole('radio', { name: 'Intake' })).toBeChecked();
    expect(sections.getByRole('radio', { name: 'Auto-merge' })).not.toBeChecked();
    unmount();
    render(<Harness section="auto-merge" flags={{ intake: false, autoMerge: true }} />);
    expect(screen.queryByRole('radiogroup', { name: 'Email settings' })).toBeNull();
    expect(button('Same issue')).toBeInTheDocument();
  });
});

describe('Intake', () => {
  it('reorders inboxes with the arrow keys, and saves only a change', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const [first, second] = handles();
    expect(button('Save')).toBeDisabled();
    screen.getAllByRole('button', { name: /^Reorder / })[0].focus();
    await user.keyboard('{ArrowDown}');
    expect(handles().slice(0, 2)).toEqual([second, first]);
    await user.click(button('Save'));
    expect(button('Save')).toBeDisabled();
  });

  it('adds regulators, reports the rest, and warns about a public domain', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const list = document.querySelector<HTMLElement>('[data-anchor="regulator-list"]')!;
    await user.type(within(list).getByRole('textbox', { name: /Add addresses/ }), 'gmail.com nope');
    await user.click(button('Add'));
    expect(within(list).getByRole('button', { name: /gmail\.com/ })).toBeInTheDocument();
    expect(list).toHaveTextContent(/nope/);
    expect(list).toHaveTextContent(/anyone|every|customers/i);
  });

  it('says so when there are no regulators', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    for (const remove of screen.getAllByRole('button', { name: /^Remove / })) await user.click(remove);
    expect(screen.getByText(/No regulator check runs until you add one/)).toBeInTheDocument();
  });
});

describe('Auto-merge rules', () => {
  it('creates a rule: shows what is missing, then adds it switched off', async () => {
    const user = userEvent.setup();
    render(<Harness section="auto-merge" />);
    await user.click(button('Rule'));
    await user.click(button('Save rule'));
    const name = screen.getByRole('textbox', { name: 'Rule name' });
    expect(name).toHaveFocus();
    expect(screen.getByText('Give the rule a name.')).toBeInTheDocument();
    expect(screen.getByText(/never compares what the emails say/)).toBeInTheDocument();
    await user.type(name, 'My rule');
    await user.click(button('Save rule'));
    expect(screen.getByRole('switch', { name: 'Turn on My rule' })).not.toBeChecked();
  });

  it('keeps an unsaved edit after leaving the form, and Cancel discards it', async () => {
    const user = userEvent.setup();
    render(<Harness section="auto-merge" />);
    await user.click(button('Same issue'));
    await user.type(screen.getByRole('textbox', { name: 'Rule name' }), ' edited');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await user.click(button('Browser back'));
    await user.click(button('Same issue'));
    expect(screen.getByRole('textbox', { name: 'Rule name' })).toHaveValue('Same issue edited');
    await user.click(button('Cancel'));
    await user.click(button('Same issue'));
    expect(screen.getByRole('textbox', { name: 'Rule name' })).toHaveValue('Same issue');
  });

  it("can't switch on a rule the system switched off", () => {
    render(<Harness section="auto-merge" />);
    expect(screen.getByRole('switch', { name: 'Turn on Same policy number' })).toBeDisabled();
    expect(screen.getByText(/“Policy number” was deleted/)).toBeInTheDocument();
  });

  it('deletes a rule after confirming', async () => {
    const user = userEvent.setup();
    render(<Harness section="auto-merge" />);
    await user.click(button('Actions for Same issue'));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete rule' }));
    expect(screen.queryByRole('button', { name: 'Same issue' })).toBeNull();
  });

  it('turns the pointer email off with the merge', async () => {
    const user = userEvent.setup();
    render(<Harness section="auto-merge" rule="new" />);
    await user.click(screen.getByRole('checkbox', { name: /Merge into the existing ticket/ }));
    const pointer = screen.getByRole('checkbox', { name: /pointer email/ });
    expect(pointer).not.toBeChecked();
    expect(pointer).toBeDisabled();
  });

  it('handles a link to a rule that is gone', () => {
    render(<Harness section="auto-merge" rule="rule-99" />);
    expect(screen.getByText('This rule no longer exists')).toBeInTheDocument();
  });
});

describe('Test on past tickets', () => {
  it('runs the picked rules, leaving out the broken one', async () => {
    const user = userEvent.setup();
    render(<Harness section="test" />);
    expect(screen.queryByText('Same policy number')).toBeNull();
    await user.click(button('Run test'));
    expect(screen.getByText('Tickets checked: 10, Would merge: 4, Would mark: 2, No change: 4')).toHaveAttribute('role', 'status');
    expect(within(screen.getByRole('table', { name: 'Test results' })).getAllByText('Would merge')).toHaveLength(4);

    // Changing what to test flags the results on screen as out of date until the next run.
    expect(screen.queryByText(/changed since this run/)).toBeNull();
    await user.click(screen.getByRole('textbox', { name: 'Period' }));
    await user.click(screen.getByRole('option', { name: 'Last 7 days' }));
    expect(screen.getByText(/changed since this run/)).toBeInTheDocument();
    await user.click(button('Run test'));
    expect(screen.queryByText(/changed since this run/)).toBeNull();
  });
});
