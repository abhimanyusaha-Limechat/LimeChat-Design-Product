import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { SettingsScreen } from '../SettingsScreen/SettingsScreen';
import { DEMO_CSAT_CONFIGS } from '../../data/csatConfigsDemo';
import { DEMO_INBOXES } from '../../data/settingsDemo';
import { ANY_CHANNEL, NAME_MAX, cloneConfig, configErrors, configSummary, configFor, movedTargets, saveConfig, surveyContent, withContent } from './csatConfigs';
import { titleMax, usesList } from '../InboxSettings/csatVariants';

const [orders, seniors] = DEMO_CSAT_CONFIGS;

describe('CSAT configurations', () => {
  it('gives a target one configuration of its type, moving it off any other', () => {
    const next = cloneConfig(orders, DEMO_CSAT_CONFIGS, 'new');
    next.targets = [orders.targets[0]];
    expect(movedTargets(DEMO_CSAT_CONFIGS, next)).toEqual([{ id: orders.targets[0], from: orders.name }]);
    const saved = saveConfig(DEMO_CSAT_CONFIGS, next);
    expect(configFor(saved, 'inbox', orders.targets[0])?.id).toBe('new');
    expect(configFor(saved, 'inbox', orders.targets[1])?.id).toBe(orders.id);
    // Another type's targets are untouched.
    expect(saved.find((c) => c.id === seniors.id)?.targets).toEqual(seniors.targets);
  });

  it('holds survey text to the strictest channel, and rejects a name already taken', () => {
    expect(titleMax('5', ANY_CHANNEL)).toBe(20);
    expect(usesList('5', ANY_CHANNEL)).toBe(true);
    const long = withContent(seniors.survey, {
      labels: { ...surveyContent(seniors.survey).labels, ratings: { ...surveyContent(seniors.survey).labels.ratings, '3': { title: 'x'.repeat(21), description: '' } } },
    });
    expect(configErrors({ ...seniors, survey: long }, [])['title-3']).toBeTruthy();
    expect(configErrors({ ...seniors, name: ` ${orders.name.toUpperCase()} ` }, [orders]).name).toBeTruthy();
    expect(configErrors(seniors, [orders])).toEqual({});
  });

  it('summarises a survey by its scale and question, and a bot by its flows', () => {
    expect(configSummary(seniors)).toBe(`3 stars · ${seniors.survey.message}`);
    expect(configSummary(DEMO_CSAT_CONFIGS[2])).toMatch(/^3 stars · \d+ flows$/);
  });

  it("holds an inbox configuration's reminder delay to a day", () => {
    const delay = { days: 2, hours: 0, minutes: 0 };
    expect(configErrors({ ...orders, reminder: { enabled: true, delay } }, []).delay).toBeTruthy();
    expect(configErrors({ ...orders, reminder: { enabled: false, delay } }, [])).toEqual({});
  });

  it('checks only the question and reminder of a link-based inbox configuration', () => {
    const noThanks = { ...orders, survey: { ...orders.survey, thankYou: '' } };
    expect(configErrors(noThanks, []).thankYou).toBeTruthy();
    expect(configErrors({ ...noThanks, sending: { ...orders.sending, format: 'link' } }, [])).toEqual({});
  });

  it('limits names, cuts a clone to fit, and needs a bot flow', () => {
    const long = { ...seniors, name: 'x'.repeat(NAME_MAX + 1) };
    expect(configErrors(long, []).name).toBeTruthy();
    const clone = cloneConfig(long, [long], 'new');
    expect(clone.name).toHaveLength(NAME_MAX);
    expect(clone.name.endsWith(' copy')).toBe(true);
    expect(cloneConfig(long, [long, clone], 'newer').name.endsWith(' copy 2')).toBe(true);
    const flows = Object.fromEntries(Object.keys(seniors.bot.flows).map((key) => [key, false])) as typeof seniors.bot.flows;
    expect(configErrors({ ...seniors, type: 'bot', bot: { ...seniors.bot, flows } }, []).flows).toBeTruthy();
  });
});

function Screen() {
  const nav = useAppNavigation();
  return (
    <SettingsScreen
      product={nav.product}
      settingsTab={nav.tab}
      manageIndustries={false}
      integration=""
      inbox={nav.inbox}
      csatConfig={nav.csatConfig}
      agent={nav.agent}
      team=""
      rule=""
      changePlan={false}
      screenStates={nav.screenStates}
      screenState={nav.screenState}
      onTabChange={nav.setTab}
      onManageIndustriesChange={() => {}}
      onIntegrationChange={() => {}}
      onInboxChange={nav.setInbox}
      onCsatConfigChange={nav.setCsatConfig}
      onAgentChange={nav.setAgent}
      onTeamChange={() => {}}
      onRuleChange={() => {}}
      onChangePlanChange={() => {}}
      onScreenStateChange={nav.setScreenState}
    />
  );
}

describe('CSAT configurations screens', () => {
  beforeEach(() => {
    window.location.hash = '#/helpdesk/settings?tab=csat';
  });

  const rowOf = async (name: string) => (await screen.findByText(name, {}, { timeout: 2000 })).closest<HTMLElement>('[role="row"]')!;
  const assign = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
    await user.click(screen.getByRole('combobox', { name: 'Assigned to' }));
    await user.click(await screen.findByRole('option', { name: label }));
  };

  it('creates an agent configuration, asks before moving an agent, and shows it on the agent', async () => {
    const user = userEvent.setup();
    render(<Screen />);
    // The type is chosen first; the page states it and offers no way to change it.
    await user.click(screen.getByRole('button', { name: 'Configuration' }));
    await user.click(within(screen.getByRole('dialog', { name: 'New CSAT configuration' })).getByRole('button', { name: /^Agent/ }));
    expect(screen.queryByRole('radio', { name: 'Inbox' })).not.toBeInTheDocument();

    // Saving an empty one says what is missing and stays on the page.
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('need attention');

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Night shift');
    await assign(user, 'Isha Kapoor');
    await user.click(screen.getByRole('button', { name: 'Copy default text to empty fields' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    const dialog = screen.getByRole('dialog', { name: 'Move to this configuration?' });
    expect(dialog).toHaveTextContent('Isha Kapoor leaves Senior support agents.');
    await user.click(within(dialog).getByRole('button', { name: 'Move and save' }));

    expect(await rowOf('Night shift')).toHaveTextContent('Isha Kapoor');
    expect(await rowOf('Senior support agents')).not.toHaveTextContent('Isha Kapoor');
  });

  it("keeps a variant added to an inbox configuration until the configuration is saved", async () => {
    const user = userEvent.setup();
    render(<Screen />);
    await user.click(screen.getByRole('button', { name: 'Configuration' }));
    await user.click(within(screen.getByRole('dialog', { name: 'New CSAT configuration' })).getByRole('button', { name: /^Inbox/ }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Festive');
    await user.click(screen.getByRole('button', { name: 'Add variant' }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Hindi');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Custom field' }), 'language');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Option' }), 'hi');
    await user.click(screen.getByRole('button', { name: 'Copy default text to empty fields' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    // Back on the configuration, which still has its name and now the variant.
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Festive');
    expect(screen.getByRole('switch', { name: 'Send the Hindi variant' })).toBeChecked();
    expect(screen.getByText('Turn all variants off to change the scale.')).toBeInTheDocument();
    await assign(user, 'Aurora Botanicals CS');
    expect(screen.getByRole('status')).toHaveTextContent('Aurora Botanicals CS is an email inbox.');
  });

  it('names the configuration on an inbox that uses one', async () => {
    const user = userEvent.setup();
    window.location.hash = `#/helpdesk/settings?inbox=${DEMO_INBOXES[1].id}`;
    render(<Screen />);
    await user.click(screen.getByRole('tab', { name: 'CSAT' }));
    await user.click(within(screen.getByRole('note')).getByRole('button', { name: orders.name }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(orders.name);
  });

  it('deletes after saying what falls back', async () => {
    const user = userEvent.setup();
    render(<Screen />);
    await user.click(within(await rowOf(orders.name)).getByRole('button', { name: /delete/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('2 inboxes go back to their current CSAT settings.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(screen.queryByText(orders.name)).not.toBeInTheDocument();
  });

  it('offers no changes to someone who can only view', async () => {
    window.location.hash = '#/helpdesk/settings?tab=csat&config=senior-agents&state=view-only';
    render(<Screen />);
    const row = await rowOf(seniors.name);
    expect(within(row).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Configuration' })).not.toBeInTheDocument();
  });
});
