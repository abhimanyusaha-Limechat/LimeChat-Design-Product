/**
 * EmailSettings — HelpDesk → Settings → Email: Intake (inbox priority, regulators) and Auto-merge
 * (rules, one rule's form, and a test on past tickets). Which of them shows comes from the URL;
 * the state comes from `useEmailSettings`, held by the Settings screen.
 *
 * The page header belongs to `SettingsPage`, so its title and buttons are exported separately as
 * `emailHeader` and `EmailSettingsActions`.
 */
import { Button, SegmentedControl } from 'arceus';
import { EMAIL_INBOXES, REGULATOR_TEAMS, emailTabs, type EmailFlags, type EmailTab } from '../../data/emailDemo';
import type { EmailSection } from '../../hooks/navigationHash';
import { Icon } from '../icons';
import { Section } from './parts';
import { RegulatorList } from './RegulatorList';
import { ReorderList } from './ReorderList';
import { RuleForm } from './RuleForm';
import { RuleList } from './RuleList';
import { RuleTest } from './RuleTest';
import { moveItem, type EmailSettingsState } from './useEmailSettings';
import './EmailSettings.css';

export interface EmailSettingsProps {
  flags: EmailFlags;
  state: EmailSettingsState;
  section: EmailSection;
  /** The open rule's id, or 'new'; '' shows the list. */
  ruleKey: string;
  onSectionChange: (section: EmailSection) => void;
  onRuleOpen: (ruleKey: string) => void;
}

const TAB_LABEL: Record<EmailTab, string> = { intake: 'Intake', 'auto-merge': 'Auto-merge' };

/** The header of an Auto-merge sub-page, or undefined on the page's own tabs. */
export function emailHeader({ section, ruleKey, state }: Pick<EmailSettingsProps, 'section' | 'ruleKey' | 'state'>) {
  if (section === 'test')
    return { title: 'Test on past tickets', description: 'See what your auto-merge rules would have done, before they touch a real ticket.' };
  if (section !== 'auto-merge' || !ruleKey) return undefined;
  const editing = state.editing(ruleKey);
  if (!editing) return { title: 'Rule not found', description: undefined };
  return { title: ruleKey === 'new' ? 'New auto-merge rule' : 'Edit auto-merge rule', description: undefined };
}

export function EmailSettingsActions({
  state,
  section,
  ruleKey,
  onSectionChange,
  onRuleOpen,
  savingIntake,
  onIntakeSaved,
}: Omit<EmailSettingsProps, 'flags'> & { savingIntake: boolean; onIntakeSaved: () => void }) {
  if (section === 'test') return null;
  if (section === 'intake')
    return (
      <Button
        size="sm"
        style={{ width: 100 }}
        loading={savingIntake}
        disabled={!state.intakeChanged}
        onClick={() => {
          state.saveIntake();
          onIntakeSaved();
        }}
      >
        Save
      </Button>
    );
  if (!ruleKey)
    return (
      <>
        <Button variant="default" size="sm" disabled={state.rules.length === 0} onClick={() => onSectionChange('test')}>
          Test on past tickets
        </Button>
        <Button size="sm" leftSection={<Icon name="plus" />} onClick={() => onRuleOpen('new')}>Rule</Button>
      </>
    );
  const editing = state.editing(ruleKey);
  if (!editing) return null;
  return (
    <>
      {editing.changed && <span className="lc-es__unsaved" role="status">Unsaved changes</span>}
      <Button
        variant="default"
        size="sm"
        onClick={() => {
          state.discardRule(ruleKey);
          onRuleOpen('');
        }}
      >
        Cancel
      </Button>
      <Button size="sm" onClick={() => state.saveRule(ruleKey) && onRuleOpen('')}>Save rule</Button>
    </>
  );
}

function Intake({ state }: { state: EmailSettingsState }) {
  const { intake, changeIntake } = state;
  const inboxes = intake.priority.flatMap((id) => EMAIL_INBOXES.find((inbox) => inbox.id === id) ?? []);
  return (
    <>
      <Section
        title="Inbox priority"
        description="An email sent to several of your addresses opens one ticket, in the inbox highest on this list."
      >
        <div data-anchor="inbox-priority-list">
          <ReorderList
            ariaLabel="Inbox priority"
            items={inboxes}
            onMove={(from, to) => changeIntake({ priority: moveItem(intake.priority, from, to) })}
            renderContent={(inbox) => (
              <>
                <span className="lc-es__label">{inbox.name}</span>
                <span className="lc-es__hint">{inbox.detail}</span>
              </>
            )}
          />
        </div>
      </Section>
      <RegulatorList
        regulators={intake.regulators}
        onChange={(regulators) => changeIntake({ regulators })}
        teams={REGULATOR_TEAMS}
        team={intake.regulatorTeam}
        onTeamChange={(regulatorTeam) => changeIntake({ regulatorTeam })}
      />
    </>
  );
}

export function EmailSettings({ flags, state, section, ruleKey, onSectionChange, onRuleOpen }: EmailSettingsProps) {
  if (section === 'test') return <RuleTest rules={state.rules} />;

  if (section === 'auto-merge' && ruleKey) {
    const editing = state.editing(ruleKey);
    if (!editing)
      return (
        <div className="lc-es">
          <div className="lc-es__card lc-es__first-run">
            <h2 className="lc-es__title">This rule no longer exists</h2>
            <p className="lc-es__hint">It may have been deleted, or the link is out of date.</p>
            <Button variant="default" size="sm" onClick={() => onRuleOpen('')}>Back to rules</Button>
          </div>
        </div>
      );
    return <RuleForm key={ruleKey} rule={editing.rule} errors={editing.errors} onChange={(rule) => state.changeRule(ruleKey, rule)} />;
  }

  const tabs = emailTabs(flags);
  return (
    <div className="lc-es">
      {tabs.length > 1 && (
        <SegmentedControl
          className="lc-es__tabs"
          aria-label="Email settings"
          data={tabs.map((tab) => ({ value: tab, label: TAB_LABEL[tab] }))}
          value={section}
          onChange={(value) => onSectionChange(value as EmailTab)}
        />
      )}
      {section === 'intake' ? (
        <Intake state={state} />
      ) : (
        <RuleList
          rules={state.rules}
          onMove={state.moveRule}
          onToggle={state.toggleRule}
          onEdit={onRuleOpen}
          onDelete={state.deleteRule}
          onAdd={() => onRuleOpen('new')}
        />
      )}
    </div>
  );
}
