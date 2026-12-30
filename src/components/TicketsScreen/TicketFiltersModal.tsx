/**
 * TicketFiltersModal — "Advanced Conversation Filters", opened from the Tickets list's Filter
 * button. Edits a draft of the filters next to a live preview of the tickets they match;
 * nothing reaches the list until "Apply Filter".
 */
import { useId, useState, type ReactNode } from 'react';
import { Badge, Button, Collapse, Modal, UnstyledButton } from 'arceus';
import type { TicketRowData } from '../../data/ticketsDemo';
import { TicketIcon, type TicketChannel } from '../TicketListItem';
import { TICKETS_SORT_OPTIONS, TICKETS_STATUS_OPTIONS, type TicketsSortOption } from '../TicketsSection';
import { ChevronDownIcon, Icon } from '../icons';
import { CsvFilter } from './CsvFilter';
import { FilterMenu } from './FilterMenu';
import {
  DATE_RANGE_OPTIONS,
  DEFAULT_FILTERS,
  OTHER_OPTIONS,
  OWNERSHIP_OPTIONS,
  sortTickets,
  summarize,
  type TicketFilters,
} from './ticketFilters';
import './TicketFiltersModal.css';

const CHANNEL_LABELS: Record<TicketChannel, string> = {
  whatsapp: 'WhatsApp',
  email: 'Email',
  instagram: 'Instagram',
  sms: 'SMS',
};
const CHANNELS = Object.keys(CHANNEL_LABELS) as TicketChannel[];

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);

export interface TicketFiltersModalProps {
  open: boolean;
  onClose: () => void;
  /** What the modal opens with. */
  filters: TicketFilters;
  sort: TicketsSortOption;
  inboxOptions: string[];
  agentOptions: string[];
  tagOptions: string[];
  /** The tickets a draft would leave in the list. */
  getMatches: (draft: TicketFilters) => TicketRowData[];
  onApply: (filters: TicketFilters, sort: TicketsSortOption) => void;
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="lc-tf-group" role="group" aria-labelledby={id}>
      <h3 id={id} className="lc-tf-heading">{title}</h3>
      {children}
    </div>
  );
}

function FilterResult({ ticket }: { ticket: TicketRowData }) {
  return (
    <li className="lc-tf-result">
      <div className="lc-tf-result__row">
        <TicketIcon name={ticket.channel} className="lc-tf-result__channel" />
        <span className="lc-tf-result__user">{ticket.user}</span>
        {ticket.isNew && <Badge size="sm" variant="light" color="primary">NEW</Badge>}
        <span className="lc-tf-result__time">{ticket.timestamp}</span>
      </div>
      <div className="lc-tf-result__row">
        <span className="lc-tf-result__message">{ticket.message}</span>
        {ticket.assignee && <span className="lc-tf-result__assignee">{ticket.assignee}</span>}
      </div>
    </li>
  );
}

/** Mounted only while the modal is open, so every opening starts from the applied filters. */
function FiltersForm({
  filters,
  sort: appliedSort,
  inboxOptions,
  agentOptions,
  tagOptions,
  getMatches,
  onApply,
}: Omit<TicketFiltersModalProps, 'open' | 'onClose'>) {
  const [draft, setDraft] = useState(filters);
  const [sort, setSort] = useState(appliedSort);
  const [advancedOpen, setAdvancedOpen] = useState(filters.channels.length > 0 || filters.tags.length > 0);
  // Remounts the CSV filter on reset, which clears its error message.
  const [resetCount, setResetCount] = useState(0);
  const advancedId = useId();
  const patch = (changes: Partial<TicketFilters>) => setDraft((d) => ({ ...d, ...changes }));
  const reset = () => {
    setDraft(DEFAULT_FILTERS);
    setResetCount((n) => n + 1);
  };
  const results = sortTickets(getMatches(draft), sort);

  return (
    <>
      <div className="lc-tf-main">
        <div className="lc-tf-sidebar lc-scrollbar-thin">
          <FilterGroup title="Filter by CSV">
            <CsvFilter key={resetCount} value={draft.csv} onChange={(csv) => patch({ csv })} />
          </FilterGroup>

          <FilterGroup title="Status filters">
            <FilterMenu
              label="Assignment"
              icon={<Icon name="user-circle" />}
              summary={draft.ownership}
              options={OWNERSHIP_OPTIONS}
              selected={[draft.ownership]}
              onPick={(ownership) => patch({ ownership })}
            />
            <FilterMenu
              label="Status"
              icon={<Icon name="circle-dashed" />}
              summary={draft.status}
              options={TICKETS_STATUS_OPTIONS}
              selected={TICKETS_STATUS_OPTIONS.filter((s) => s === draft.status)}
              onPick={(status) => patch({ status })}
            />
          </FilterGroup>

          <FilterGroup title="Frequently used filters">
            <FilterMenu
              label="Date range"
              icon={<Icon name="calendar" />}
              summary={draft.dateRange}
              options={DATE_RANGE_OPTIONS}
              selected={[draft.dateRange]}
              onPick={(dateRange) => patch({ dateRange })}
            />
            <FilterMenu
              label="Inboxes"
              icon={<Icon name="inbox" />}
              summary={summarize(draft.inboxes, 'All inboxes', 'inboxes')}
              options={inboxOptions}
              selected={draft.inboxes}
              onPick={(inbox) => patch({ inboxes: toggle(draft.inboxes, inbox) })}
              multiple
              searchable
            />
            <FilterMenu
              label="Agents"
              icon={<Icon name="user" />}
              summary={summarize(draft.agents, 'All Agents', 'agents')}
              options={agentOptions}
              selected={draft.agents}
              onPick={(agent) => patch({ agents: toggle(draft.agents, agent) })}
              multiple
            />
            <FilterMenu
              label="Other filters"
              icon={<Icon name="adjustments" />}
              summary={summarize(draft.others, 'Others', 'other filters')}
              options={OTHER_OPTIONS}
              selected={draft.others}
              onPick={(other) => patch({ others: toggle(draft.others, other) })}
              multiple
            />
          </FilterGroup>

          <div>
            <UnstyledButton
              className="lc-tf-heading lc-tf-advanced"
              aria-expanded={advancedOpen}
              aria-controls={advancedId}
              onClick={() => setAdvancedOpen((o) => !o)}
            >
              <ChevronDownIcon />
              Advanced filters
            </UnstyledButton>
            <Collapse id={advancedId} in={advancedOpen}>
              <div className="lc-tf-group lc-tf-group--advanced">
                <FilterMenu
                  label="Channels"
                  icon={<Icon name="phone" />}
                  summary={summarize(draft.channels.map((c) => CHANNEL_LABELS[c]), 'All channels', 'channels')}
                  options={CHANNELS}
                  optionLabel={(channel) => CHANNEL_LABELS[channel]}
                  selected={draft.channels}
                  onPick={(channel) => patch({ channels: toggle(draft.channels, channel) })}
                  multiple
                />
                <FilterMenu
                  label="Tags"
                  icon={<Icon name="tag" />}
                  summary={summarize(draft.tags, 'All tags', 'tags')}
                  options={tagOptions}
                  selected={draft.tags}
                  onPick={(tag) => patch({ tags: toggle(draft.tags, tag) })}
                  multiple
                />
              </div>
            </Collapse>
          </div>
        </div>

        <section className="lc-tf-results" aria-label="Filtered results">
          <div className="lc-tf-results__header">
            <h3 className="lc-tf-heading" aria-live="polite">Filtered results ({results.length})</h3>
            <div className="lc-tf-results__sort">
              <FilterMenu
                label="Sort by"
                summary={sort}
                options={TICKETS_SORT_OPTIONS}
                selected={[sort]}
                onPick={setSort}
              />
            </div>
          </div>
          {results.length === 0 ? (
            <p className="lc-tf-empty">No tickets match these filters.</p>
          ) : (
            // Scrollable, so it has to be reachable by keyboard.
            <ul className="lc-tf-results__list lc-scrollbar-thin" tabIndex={0} aria-label="Matching tickets">
              {results.map((ticket) => (
                <FilterResult key={ticket.id} ticket={ticket} />
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="lc-tf-footer">
        <Button variant="subtle" color="red" size="sm" onClick={reset}>
          Reset all
        </Button>
        <Button variant="filled" color="primary" size="sm" onClick={() => onApply(draft, sort)}>
          Apply Filter
        </Button>
      </div>
    </>
  );
}

export function TicketFiltersModal({ open, onClose, ...form }: TicketFiltersModalProps) {
  return (
    <Modal
      centered
      opened={open}
      onClose={onClose}
      title="Advanced Conversation Filters"
      size={904}
      classNames={{ content: 'lc-tf-content', body: 'lc-tf-body' }}
      styles={{
        header: { padding: '0 32px', height: 64, alignItems: 'center', borderBottom: '1px solid var(--mantine-color-gray-3)' },
        body: { padding: 0 },
      }}
    >
      <FiltersForm {...form} />
    </Modal>
  );
}
