/**
 * RegulatorList — the addresses and domains whose emails are always handled by an agent. Accepts
 * one entry or a pasted list, and says what it couldn't add.
 */
import { useId, useState } from 'react';
import { Button, Select, Textarea, type SelectItem } from 'arceus';
import { Icon } from '../icons';
import { isPublicDomain, parseRegulators, type ParsedRegulators } from './regulators';
import { Notice, Section } from './parts';

export interface RegulatorListProps {
  regulators: string[];
  onChange: (regulators: string[]) => void;
  teams: SelectItem[];
  /** A team id; '' leaves regulator tickets to the usual assignment. */
  team: string;
  onTeamChange: (teamId: string) => void;
}

export function RegulatorList({ regulators, onChange, teams, team, onTeamChange }: RegulatorListProps) {
  const inputId = useId();
  const teamId = useId();
  const [text, setText] = useState('');
  const [result, setResult] = useState<ParsedRegulators | null>(null);
  const publicDomains = regulators.filter(isPublicDomain);

  const add = () => {
    const parsed = parseRegulators(text, regulators);
    if (parsed.added.length > 0) onChange([...regulators, ...parsed.added]);
    setResult(parsed);
    // What couldn't be read stays in the box to be fixed.
    setText(parsed.invalid.join('\n'));
  };

  return (
    <Section
      title="Regulators"
      description="When one of these is in From, To or CC, the ticket goes straight to an agent. The bot never replies to it and it is never auto-merged."
    >
      <div className="lc-es__card" data-anchor="regulator-list">
        <div className="lc-es__card-block">
          <label className="lc-es__label" htmlFor={inputId}>Add addresses or domains</label>
          <p className="lc-es__hint" id={`${inputId}-hint`}>
            A domain also covers its subdomains. Paste a list to add many at once.
          </p>
          <div className="lc-es__add">
            <Textarea
              id={inputId}
              aria-describedby={`${inputId}-hint`}
              autosize
              minRows={1}
              maxRows={6}
              placeholder="ombudsman.example or name@authority.example"
              value={text}
              error={!!result?.invalid.length}
              onChange={(e) => {
                setText(e.currentTarget.value);
                setResult(null);
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                if (text.trim()) add();
              }}
            />
            <Button variant="outline" size="sm" disabled={!text.trim()} onClick={add}>Add</Button>
          </div>
          <div role="status">
            {result && result.invalid.length > 0 && (
              <p className="lc-es__error">
                Not a full address or domain: {result.invalid.join(', ')}
              </p>
            )}
            {result && result.duplicates.length > 0 && (
              <p className="lc-es__hint">Already on the list: {result.duplicates.join(', ')}</p>
            )}
          </div>

          {publicDomains.length > 0 && (
            <Notice>
              {publicDomains.join(', ')} {publicDomains.length === 1 ? 'is a public email service' : 'are public email services'}.
              Every customer who writes from there would skip the bot. Add the regulator's full address instead.
            </Notice>
          )}

          {regulators.length === 0 ? (
            <p className="lc-es__hint">No regulator check runs until you add one.</p>
          ) : (
            <ul className="lc-es__chips" aria-label="Regulators">
              {regulators.map((entry) => (
                <li key={entry} className="lc-es__chip" data-warning={isPublicDomain(entry) || undefined}>
                  {entry}
                  <button
                    type="button"
                    aria-label={`Remove ${entry}`}
                    onClick={() => onChange(regulators.filter((r) => r !== entry))}
                  >
                    <Icon name="close" width={12} height={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lc-es__row">
          <div>
            <label className="lc-es__label" htmlFor={teamId}>Assign to team</label>
            <p className="lc-es__hint">Optional. Without one, your ticket assignment settings apply.</p>
          </div>
          <Select
            id={teamId}
            data={teams}
            value={team || null}
            placeholder="No team"
            clearable
            onChange={(value) => onTeamChange(value ?? '')}
          />
        </div>
      </div>
    </Section>
  );
}
