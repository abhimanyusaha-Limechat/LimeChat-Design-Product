/**
 * RuleTest — "Test on past tickets": what the rules would have merged or marked over a period.
 * Changes nothing. Rules that are Off can be tested too, so they can be checked before going live.
 */
import { useMemo, useState } from 'react';
import { Button, MultiSelect, SegmentedControl, Select } from 'arceus';
import { DEMO_PAST_EMAILS, RULE_FIELDS } from '../../data/emailDemo';
import { DataTable, DataTableEmpty, DataTableHead, DataTableRow } from '../DataTable';
import { Notice } from './parts';
import { isValid, testRules, validateRule, type AutoMergeRule, type RuleTestResult } from './autoMergeRules';

const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
];

const RESULT_LABEL: Record<RuleTestResult['outcome'], string> = {
  merged: 'Would merge',
  marked: 'Would mark',
  none: 'No change',
};

const NEVER_CHECKED_LABEL = { regulator: 'Regulator, never checked', 'no-reply': 'No-reply sender, never checked' };

/** What the AI returned for the winning ticket, e.g. "score 92". */
function aiValues({ rule, ticket }: RuleTestResult): string {
  return (rule?.ai?.outputs ?? [])
    .flatMap((o) => (ticket?.ai?.[o.name] ? [`${o.name.replace(/_/g, ' ')} ${ticket.ai[o.name]}`] : []))
    .join(', ');
}

function Ticket({ number, subject }: { number: string; subject: string }) {
  return (
    <>
      <span className="lc-es__ticket-number">#{number}</span>
      <span className="lc-es__ticket-subject" title={subject}>{subject}</span>
    </>
  );
}

export function RuleTest({ rules }: { rules: AutoMergeRule[] }) {
  const testable = rules.filter((r) => isValid(validateRule(r, RULE_FIELDS)));
  const [period, setPeriod] = useState('30');
  const [picked, setPicked] = useState(() => testable.map((r) => r.id));
  const [run, setRun] = useState<{ period: string; ruleIds: string[] } | null>(null);
  const [view, setView] = useState('changed');

  const results = useMemo(
    () =>
      run &&
      testRules(
        rules.filter((r) => run.ruleIds.includes(r.id)),
        DEMO_PAST_EMAILS.filter((email) => email.receivedDaysAgo <= Number(run.period)),
      ),
    [run, rules],
  );
  const count = (outcome: RuleTestResult['outcome']) => results?.filter((r) => r.outcome === outcome).length ?? 0;
  const visible = results?.filter((r) => view === 'all' || r.outcome !== 'none') ?? [];
  const summary = [
    { key: 'checked', label: 'Tickets checked', value: results?.length ?? 0 },
    ...(['merged', 'marked', 'none'] as const).map((key) => ({ key, label: RESULT_LABEL[key], value: count(key) })),
  ];
  const stale = run && (run.period !== period || run.ruleIds.join() !== picked.join());

  return (
    <div className="lc-es lc-es--wide">
      <div className="lc-es__card lc-es__test-setup">
        <Select label="Period" allowDeselect={false} data={PERIODS} value={period} onChange={(p) => p && setPeriod(p)} />
        <MultiSelect
          label="Rules to test"
          placeholder="Pick rules"
          data={testable.map((r) => ({ value: r.id, label: r.enabled ? r.name : `${r.name} (Off)` }))}
          value={picked}
          onChange={setPicked}
        />
        <Button size="sm" disabled={picked.length === 0} onClick={() => setRun({ period, ruleIds: picked })}>
          Run test
        </Button>
        <p className="lc-es__hint">
          Nothing is changed on real tickets. This prototype uses sample tickets with fixed AI answers, so editing a prompt
          doesn't change the result; editing conditions, scores and order does.
        </p>
      </div>

      <div data-anchor="rule-test-results">
        {/* Read out after each run; the figures below are the same thing for the eye. */}
        <p className="lc-es__sr-only" role="status">
          {results && summary.map(({ label, value }) => `${label}: ${value}`).join(', ')}
        </p>
        {!results ? (
          <p className="lc-es__empty">Run the test to see what these rules would have done.</p>
        ) : (
          <>
            {stale && <Notice>The period or rules have changed since this run. Run the test again to update the results.</Notice>}
            <div className="lc-es__test-summary">
              <div className="lc-es__figures" aria-hidden="true">
                {summary.map(({ key, label, value }) => (
                  <div key={key} className="lc-es__figure" data-outcome={key}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
              <SegmentedControl
                size="xs"
                aria-label="Show"
                data={[{ value: 'changed', label: 'Changed' }, { value: 'all', label: 'All' }]}
                value={view}
                onChange={setView}
              />
            </div>
            <DataTable aria-label="Test results" className="lc-es__results">
              <DataTableHead>
                {['New ticket', 'Main ticket', 'Rule', 'Result'].map((header) => (
                  <div key={header} role="columnheader" className="lc-es__result-cell">{header}</div>
                ))}
              </DataTableHead>
              {visible.length === 0 ? (
                <DataTableEmpty>These rules wouldn't have changed any ticket in this period.</DataTableEmpty>
              ) : (
                visible.map((result) => {
                  const { email, rule, ticket, outcome } = result;
                  const ai = aiValues(result);
                  return (
                    <DataTableRow key={email.number}>
                      <div role="cell" className="lc-es__result-cell"><Ticket number={email.number} subject={email.subject} /></div>
                      <div role="cell" className="lc-es__result-cell">
                        {ticket ? <Ticket number={ticket.number} subject={ticket.subject} /> : '—'}
                      </div>
                      <div role="cell" className="lc-es__result-cell">
                        {rule?.name ?? '—'}
                        {ai && <span className="lc-es__ticket-subject">{ai}</span>}
                      </div>
                      <div role="cell" className="lc-es__result-cell">
                        <span className="lc-es__outcome" data-outcome={outcome}>{RESULT_LABEL[outcome]}</span>
                        {email.neverChecked && (
                          <span className="lc-es__ticket-subject">{NEVER_CHECKED_LABEL[email.neverChecked]}</span>
                        )}
                      </div>
                    </DataTableRow>
                  );
                })
              )}
            </DataTable>
          </>
        )}
      </div>
    </div>
  );
}
