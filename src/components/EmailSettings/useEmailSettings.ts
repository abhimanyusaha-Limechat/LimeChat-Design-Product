/**
 * State behind Settings → Email. The Settings screen owns it, so unsaved edits survive moving
 * between tabs and Back/Forward, and are dropped on leaving Settings like every other tab's.
 */
import { useState } from 'react';
import { DEMO_AUTO_MERGE_RULES, DEMO_REGULATORS, EMAIL_INBOXES, RULE_FIELDS } from '../../data/emailDemo';
import { isValid, newRule, validateRule, type AutoMergeRule } from './autoMergeRules';

export interface IntakeSettings {
  /** Email inbox ids, highest priority first. */
  priority: string[];
  regulators: string[];
  regulatorTeam: string;
}

const DEFAULT_INTAKE: IntakeSettings = {
  priority: EMAIL_INBOXES.map((inbox) => inbox.id),
  regulators: DEMO_REGULATORS,
  regulatorTeam: '',
};

interface RuleDraft {
  rule: AutoMergeRule;
  /** Errors stay hidden until the first try at saving. */
  attempted: boolean;
}

export const moveItem = <T,>(list: readonly T[], from: number, to: number): T[] => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function useEmailSettings() {
  const [savedIntake, setSavedIntake] = useState(DEFAULT_INTAKE);
  const [intake, setIntake] = useState(DEFAULT_INTAKE);
  const [rules, setRules] = useState(DEMO_AUTO_MERGE_RULES);
  // Unsaved edits by the name the URL gives the rule: its id, or 'new'.
  const [drafts, setDrafts] = useState<Record<string, RuleDraft>>({});
  // Counts up so a deleted rule's id, which may still be in a link, is never reused.
  const [nextId, setNextId] = useState(DEMO_AUTO_MERGE_RULES.length + 1);

  /** The rule behind a URL key as last saved, or a blank one for 'new'. Undefined if it's gone. */
  const savedRule = (key: string) => (key === 'new' ? newRule(`rule-${nextId}`) : rules.find((r) => r.id === key));

  const dropDraft = (key: string) =>
    setDrafts((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key)));

  return {
    intake,
    savedIntake,
    intakeChanged: !same(intake, savedIntake),
    changeIntake: (patch: Partial<IntakeSettings>) => setIntake((prev) => ({ ...prev, ...patch })),
    saveIntake: () => setSavedIntake(intake),

    rules,
    moveRule: (from: number, to: number) => setRules((prev) => moveItem(prev, from, to)),
    toggleRule: (id: string) => setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))),
    deleteRule: (id: string) => {
      setRules((prev) => prev.filter((r) => r.id !== id));
      dropDraft(id);
    },

    /** What the rule form shows for a URL key. */
    editing: (key: string) => {
      const saved = savedRule(key);
      if (!saved) return undefined;
      const { rule, attempted } = drafts[key] ?? { rule: saved, attempted: false };
      return {
        rule,
        // On/Off is changed from the list, not the form.
        changed: !same({ ...rule, enabled: saved.enabled }, saved),
        errors: attempted ? validateRule(rule, RULE_FIELDS) : {},
      };
    },
    changeRule: (key: string, rule: AutoMergeRule) =>
      setDrafts((prev) => ({ ...prev, [key]: { rule, attempted: prev[key]?.attempted ?? false } })),
    discardRule: dropDraft,
    /** Saves the open rule and returns true, or shows what's missing and returns false. */
    saveRule: (key: string): boolean => {
      const saved = savedRule(key);
      if (!saved) return false;
      const rule = drafts[key]?.rule ?? saved;
      if (!isValid(validateRule(rule, RULE_FIELDS))) {
        setDrafts((prev) => ({ ...prev, [key]: { rule, attempted: true } }));
        return false;
      }
      const next: AutoMergeRule = { ...rule, name: rule.name.trim(), enabled: saved.enabled, offReason: undefined };
      setRules((prev) => (key === 'new' ? [...prev, next] : prev.map((r) => (r.id === key ? next : r))));
      if (key === 'new') setNextId((n) => n + 1);
      dropDraft(key);
      return true;
    },
  };
}

export type EmailSettingsState = ReturnType<typeof useEmailSettings>;
