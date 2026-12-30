/**
 * TicketsBulkModifyModal — LimeChat design system (Figma "Marketing components", node 472:5403).
 *
 * Opened from the Tickets list's bulk-select "Modify" action: reassign
 * agent/team, change status, add a tag, mark starred, send a message, and fill
 * custom fields for every selected ticket at once.
 *
 *   <TicketsBulkModifyModal
 *     open={open} onClose={close} selectedCount={checkedIds.size} customFields={fields}
 *     onApply={(values) => modifyTickets(values)}
 *   />
 */
import { useState } from 'react';
import { TICKETS_STATUS_OPTIONS } from '../TicketsSection';
import { Icon } from '../icons';
import { CustomFieldsPicker, changesTickets, type CustomField, type CustomFieldEdits } from './CustomFieldsPicker';
import './TicketsBulkModifyModal.css';
import { Button, Modal, Select, Stack, Textarea } from 'arceus';

export interface TicketsBulkModifyValues {
  agent: string;
  team: string;
  status: string;
  tags: string;
  note: string;
  markStarred: boolean;
  customFields: CustomFieldEdits;
}

const DEFAULTS: TicketsBulkModifyValues = {
  agent: '',
  team: '',
  status: '',
  tags: '',
  note: '',
  markStarred: false,
  customFields: {},
};

const AGENT_OPTIONS = ['John Adams', 'Jane Cooper', 'Marcus Lee', 'Priya Nair'];
const TEAM_OPTIONS = ['Marketing', 'Support', 'Billing', 'Escalations'];
const TAG_OPTIONS = ['VIP', 'Refund', 'Bug', 'Feedback'];

const hasChanges = ({ agent, team, status, tags, note, markStarred, customFields }: TicketsBulkModifyValues) =>
  markStarred ||
  [agent, team, status, tags, note.trim()].some(Boolean) ||
  Object.values(customFields).some(changesTickets);

export interface TicketsBulkModifyModalProps {
  open: boolean;
  onClose: () => void;
  /** Number of tickets the bulk action applies to, shown in the title. */
  selectedCount: number;
  /** The custom fields that can be added. */
  customFields: CustomField[];
  onApply?: (values: TicketsBulkModifyValues) => void;
}

/** Mounted only while the modal is open, so every opening starts blank. */
function BulkModifyForm({ customFields, onClose, onApply }: Omit<TicketsBulkModifyModalProps, 'open' | 'selectedCount'>) {
  const [values, setValues] = useState(DEFAULTS);
  const patch = (changes: Partial<TicketsBulkModifyValues>) => setValues((v) => ({ ...v, ...changes }));

  return (
    <>
      <Stack gap="md">
        <div className="lc-tbm-grid">
          <Select
            label="Agents"
            placeholder="Assign Agents"
            size="sm"
            searchable
            data={AGENT_OPTIONS}
            value={values.agent || null}
            onChange={(v) => patch({ agent: v ?? '' })}
          />
          <Select
            label="Teams"
            placeholder="Assign Teams"
            size="sm"
            searchable
            data={TEAM_OPTIONS}
            value={values.team || null}
            onChange={(v) => patch({ team: v ?? '' })}
          />
          <Select
            label="Assign Status"
            placeholder="Assign status"
            size="sm"
            data={TICKETS_STATUS_OPTIONS}
            value={values.status || null}
            onChange={(v) => patch({ status: v ?? '' })}
          />
          <Select
            className="lc-tbm-tags"
            label="Assign Tags"
            placeholder="All Tags"
            size="sm"
            data={TAG_OPTIONS}
            value={values.tags || null}
            onChange={(v) => patch({ tags: v ?? '' })}
          />
          <div className="lc-tbm-actions">
            <span className="lc-tbm-label">Actions</span>
            <Button
              className={values.markStarred ? undefined : 'lc-tbm-quiet'}
              variant="outline"
              color={values.markStarred ? 'primary' : 'gray'}
              size="sm"
              leftSection={<Icon name="star" className="lc-tbm-star" />}
              aria-pressed={values.markStarred}
              onClick={() => patch({ markStarred: !values.markStarred })}
            >
              Mark Starred
            </Button>
          </div>
        </div>

        <Textarea
          label="Send message"
          rows={3}
          placeholder="Press Shift + Enter for a new line. Type '/' to browse canned responses."
          value={values.note}
          onChange={(e) => patch({ note: e.currentTarget.value })}
        />

        <CustomFieldsPicker
          fields={customFields}
          values={values.customFields}
          onChange={(edits) => patch({ customFields: edits })}
        />
      </Stack>

      <Modal.Footer>
        <Button className="lc-tbm-clear" variant="subtle" color="red" size="sm" onClick={() => setValues(DEFAULTS)}>
          Clear All
        </Button>
        <Button className="lc-tbm-quiet" variant="outline" color="gray" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="filled" color="primary" size="sm" disabled={!hasChanges(values)} onClick={() => onApply?.(values)}>
          Apply Changes
        </Button>
      </Modal.Footer>
    </>
  );
}

export function TicketsBulkModifyModal({ open, onClose, selectedCount, customFields, onApply }: TicketsBulkModifyModalProps) {
  return (
    <Modal
      centered
      opened={open}
      onClose={onClose}
      title={
        <span className="lc-tbm-title">
          <span className="lc-tbm-count">{selectedCount}</span> Ticket{selectedCount === 1 ? '' : 's'} selected
        </span>
      }
      size={719}
    >
      <BulkModifyForm customFields={customFields} onClose={onClose} onApply={onApply} />
    </Modal>
  );
}

export default TicketsBulkModifyModal;
