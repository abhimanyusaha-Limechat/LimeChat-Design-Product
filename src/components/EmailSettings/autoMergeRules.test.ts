import { describe, expect, it } from 'vitest';
import { DEMO_AUTO_MERGE_RULES, DEMO_PAST_EMAILS, RULE_FIELDS } from '../../data/emailDemo';
import {
  describeRule,
  isValid,
  mergesWithoutComparing,
  newRule,
  testRules,
  unknownVariables,
  validateRule,
  type AiStep,
  type AutoMergeRule,
  type PastEmail,
  type PastTicket,
} from './autoMergeRules';

const rule = (patch: Partial<AutoMergeRule> = {}): AutoMergeRule => ({ ...newRule('r'), name: 'Rule', ...patch });
const scoreStep = (cutOff: string): AiStep => ({
  prompt: 'Score it',
  outputs: [{ id: 'o1', name: 'score', type: 'score', options: [] }],
  conditions: [{ id: 'a1', outputId: 'o1', operator: 'at-least', value: cutOff }],
});
const ticket = (patch: Partial<PastTicket> = {}): PastTicket => ({
  number: '1', subject: 'Old', messages: '', status: 'open', createdHoursAgo: 10, lastActivityHoursAgo: 5, ...patch,
});
const email = (existing: PastTicket[], patch: Partial<PastEmail> = {}): PastEmail => ({
  number: '9', inboxId: 'in-1', receivedDaysAgo: 1, customer: 'A', sender: 'a@example.com', subject: 'About 1', body: '', existing, ...patch,
});
const test1 = (r: AutoMergeRule[], e: PastEmail) => testRules(r, [e])[0];

describe('testRules', () => {
  it('stops at the first rule that matches', () => {
    const first = rule({ id: 'first', actions: { ...newRule('x').actions, merge: false, label: 'possible-duplicate' } });
    expect(test1([first, rule({ id: 'second' })], email([ticket()]))).toMatchObject({ rule: { id: 'first' }, outcome: 'marked' });
  });

  it('picks the matching ticket with the latest activity', () => {
    const existing = [ticket({ number: '1', lastActivityHoursAgo: 9 }), ticket({ number: '2', lastActivityHoursAgo: 2 })];
    expect(test1([rule()], email(existing)).ticket?.number).toBe('2');
  });

  it('checks at most the 10 most recently active tickets', () => {
    const busy = Array.from({ length: 10 }, (_, i) => ticket({ number: `${i + 10}`, status: 'waiting', lastActivityHoursAgo: i }));
    const openOnly = rule({ conditions: [{ id: 'c', kind: 'status', statuses: ['open'], resolvedWithinDays: 7 }] });
    const eleventh = ticket({ lastActivityHoursAgo: 99 });
    expect(test1([openOnly], email([...busy, eleventh])).outcome).toBe('none');
    expect(test1([openOnly], email([...busy.slice(1), eleventh])).outcome).toBe('merged');
  });

  it.each(['closed', 'merged', 'internal'] as const)('never checks a %s ticket', (status) => {
    expect(test1([rule()], email([ticket({ status })])).outcome).toBe('none');
  });

  it.each(['regulator', 'no-reply'] as const)('never checks a %s email', (neverChecked) => {
    expect(test1([rule()], email([ticket()], { neverChecked })).outcome).toBe('none');
  });

  it('skips a rule for other inboxes', () => {
    expect(test1([rule({ inboxes: ['in-2'] })], email([ticket()])).outcome).toBe('none');
  });

  it('needs an AI answer, and compares it with the cut-off', () => {
    const ai = scoreStep('75');
    expect(test1([rule({ ai })], email([ticket()])).outcome).toBe('none');
    expect(test1([rule({ ai })], email([ticket({ ai: { score: '74' } })])).outcome).toBe('none');
    expect(test1([rule({ ai })], email([ticket({ ai: { score: '75' } })])).outcome).toBe('merged');
  });

  it('limits by age: 72 hours since created, 7 days since resolved', () => {
    const created = rule({ conditions: [{ id: 'c', kind: 'created', amount: 72, unit: 'hours' }] });
    expect(test1([created], email([ticket({ createdHoursAgo: 72 })])).outcome).toBe('merged');
    expect(test1([created], email([ticket({ createdHoursAgo: 73 })])).outcome).toBe('none');
    const resolved = rule({ conditions: [{ id: 'c', kind: 'status', statuses: ['resolved'], resolvedWithinDays: 7 }] });
    expect(test1([resolved], email([ticket({ status: 'resolved', resolvedDaysAgo: 7 })])).outcome).toBe('merged');
    expect(test1([resolved], email([ticket({ status: 'resolved', resolvedDaysAgo: 8 })])).outcome).toBe('none');
  });

  it("fills variables, and doesn't match on one that fills in as nothing", () => {
    const contains = (value: string) =>
      rule({ conditions: [{ id: 'c', kind: 'text', field: 'email.subject', operator: 'contains', value }] });
    expect(test1([contains('{{ticket.number}}')], email([ticket()])).outcome).toBe('merged');
    expect(test1([contains('{{ticket.labels}}')], email([ticket()])).outcome).toBe('none');
  });

  it('changes the demo results when a cut-off changes', () => {
    const merged = (cutOff: string) =>
      testRules([rule({ ai: scoreStep(cutOff) })], DEMO_PAST_EMAILS).filter((r) => r.outcome === 'merged').length;
    expect(merged('90')).toBeLessThan(merged('50'));
  });
});

describe('validateRule', () => {
  const errors = (patch: Partial<AutoMergeRule>) => validateRule(rule(patch), RULE_FIELDS);

  it('accepts every demo rule except the one whose field was deleted', () => {
    expect(DEMO_AUTO_MERGE_RULES.filter((r) => !isValid(validateRule(r, RULE_FIELDS))).map((r) => !!r.offReason)).toEqual([true]);
  });

  it('asks for a name, an inbox, a condition and an action', () => {
    const actions = { merge: false, pointerEmail: false, label: null, field: null, note: null };
    expect(Object.keys(errors({ name: ' ', inboxes: [], conditions: [], actions }))).toEqual(['name', 'inboxes', 'conditions', 'actions']);
  });

  it('rejects unknown variables, and AI values before the AI has run', () => {
    const { actions } = newRule('x');
    expect(errors({ ai: { ...scoreStep('80'), prompt: '{{ai.score}}' } }).ai).toHaveLength(1);
    expect(errors({ actions: { ...actions, note: '{{ticket.nope}}' } }).actions).toHaveLength(1);
    expect(errors({ ai: scoreStep('80'), actions: { ...actions, note: 'Score {{ai.score}}' } })).toEqual({});
  });

  it('rejects a condition on a value the AI no longer returns, and a score over 100', () => {
    expect(errors({ ai: { ...scoreStep('80'), outputs: [{ id: 'o2', name: 'other', type: 'text', options: [] }] } })['ai-conditions']).toHaveLength(1);
    expect(errors({ ai: scoreStep('101') })['ai-conditions']).toHaveLength(1);
  });
});

describe('mergesWithoutComparing', () => {
  it('warns only for a merge that ignores what the email says', () => {
    expect(mergesWithoutComparing(rule())).toBe(true);
    expect(mergesWithoutComparing(rule({ ai: scoreStep('80') }))).toBe(false);
    expect(mergesWithoutComparing(rule({ actions: { ...newRule('x').actions, merge: false, label: 'a' } }))).toBe(false);
    expect(
      mergesWithoutComparing(rule({ conditions: [{ id: 'c', kind: 'text', field: 'email.subject', operator: 'contains', value: 'x' }] })),
    ).toBe(false);
  });
});

it('unknownVariables reads tokens with or without spaces', () => {
  expect(unknownVariables('{{ email.subject }} {{nope}} {{ai.score}}', ['score'])).toEqual(['nope']);
});

it('describeRule reads as a sentence', () => {
  expect(describeRule(rule({ ai: scoreStep('80') }), RULE_FIELDS)).toBe(
    'If status is Open, Bot, Waiting or Follow-up and AI score is at least 80, merge and send a pointer email.',
  );
});
