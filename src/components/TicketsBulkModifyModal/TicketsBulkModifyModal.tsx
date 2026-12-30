/**
 * TicketsBulkModifyModal — LimeChat design system.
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
import { Button } from '../Button';
import { Modal, ModalTextarea } from '../Modal';
import { TICKETS_STATUS_OPTIONS } from '../TicketsSection';
import { Icon } from '../icons';
import { CustomFieldsPicker, changesTickets, type CustomField, type CustomFieldEdits } from './CustomFieldsPicker';
import { MenuSelectField } from './MenuSelectField';
import './TicketsBulkModifyModal.css';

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

const toOptions = (labels: readonly string[]) => labels.map((label) => ({ value: label, label }));
const AGENT_OPTIONS = toOptions(['John Adams', 'Jane Cooper', 'Marcus Lee', 'Priya Nair']);
const TEAM_OPTIONS = toOptions(['Marketing', 'Support', 'Billing', 'Escalations']);
const STATUS_OPTIONS = toOptions(TICKETS_STATUS_OPTIONS);
const TAG_OPTIONS = toOptions(['VIP', 'Refund', 'Bug', 'Feedback']);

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
      <div className="lc-tbm-grid">
        <MenuSelectField
          label="Agents"
          placeholder="Assign Agents"
          searchable
          options={AGENT_OPTIONS}
          value={values.agent}
          onChange={(agent) => patch({ agent })}
        />
        <MenuSelectField
          label="Teams"
          placeholder="Assign Teams"
          searchable
          options={TEAM_OPTIONS}
          value={values.team}
          onChange={(team) => patch({ team })}
        />
        <MenuSelectField
          label="Assign Status"
          placeholder="Assign status"
          options={STATUS_OPTIONS}
          value={values.status}
          onChange={(status) => patch({ status })}
        />
        <MenuSelectField
          className="lc-tbm-tags"
          label="Assign Tags"
          placeholder="All Tags"
          options={TAG_OPTIONS}
          value={values.tags}
          onChange={(tags) => patch({ tags })}
        />
        <div className="lc-tbm-actions">
          <span className="lc-select__label">Actions</span>
          <Button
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

      <ModalTextarea
        label="Send message"
        placeholder="Press Shift + Enter for a new line. Type '/' to browse canned responses."
        value={values.note}
        onChange={(e) => patch({ note: e.currentTarget.value })}
      />

      <CustomFieldsPicker
        fields={customFields}
        values={values.customFields}
        onChange={(edits) => patch({ customFields: edits })}
      />

      <div className="lc-modal__actions lc-tbm-footer">
        <Button className="lc-tbm-clear" variant="subtle" color="red" size="sm" onClick={() => setValues(DEFAULTS)}>
          Clear All
        </Button>
        <Button variant="outline" color="gray" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="filled" color="primary" size="sm" disabled={!hasChanges(values)} onClick={() => onApply?.(values)}>
          Apply Changes
        </Button>
      </div>
    </>
  );
}

export function TicketsBulkModifyModal({ open, onClose, selectedCount, customFields, onApply }: TicketsBulkModifyModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <>
          <span className="lc-tbm-count">{selectedCount}</span> Ticket{selectedCount === 1 ? '' : 's'} selected
        </>
      }
      width={719}
      className="lc-tbm lc-scrollbar-thin"
    >
      <BulkModifyForm customFields={customFields} onClose={onClose} onApply={onApply} />
    </Modal>
  );
}

export default TicketsBulkModifyModal;
