import { useId, useState } from 'react';
import { ActionIcon, Checkbox, Select, Stack } from 'arceus';
import { CascadingSelect, type CascadingOption } from '../CascadingSelect';
import { TrashIcon } from '../icons';

export interface CustomField {
  id: string;
  label: string;
  /** Up to 3 levels deep, through each option's `children`. */
  options: CascadingOption[];
  /** Headings for the levels below the first, which uses `label`. */
  levelLabels?: string[];
}

export interface CustomFieldEdit {
  /** The option picked at each level, outermost first. Empty until filled in. */
  path: string[];
  /** Replace the value on tickets that already have one. */
  overwriteCurrent: boolean;
  /** Set the value on tickets where the field is empty. */
  overwriteEmpty: boolean;
}

/** Keyed by field id, in the order the fields were added. */
export type CustomFieldEdits = Record<string, CustomFieldEdit>;

// Filling blanks loses nothing, so replacing existing data is left for the agent to opt into.
const NEW_EDIT: CustomFieldEdit = { path: [], overwriteCurrent: false, overwriteEmpty: true };

const appliesNowhere = (edit: CustomFieldEdit) => !edit.overwriteCurrent && !edit.overwriteEmpty;

/** Whether applying this edit could change any ticket. */
export const changesTickets = (edit: CustomFieldEdit) => edit.path.length > 0 && !appliesNowhere(edit);

export interface CustomFieldsPickerProps {
  fields: CustomField[];
  values: CustomFieldEdits;
  onChange: (values: CustomFieldEdits) => void;
}

/** Search or pick a custom field to add it below, where it can be filled in or removed. */
export function CustomFieldsPicker({ fields, values, onChange }: CustomFieldsPickerProps) {
  const [search, setSearch] = useState('');
  const pickerId = useId();
  const added = Object.keys(values).flatMap((id) => fields.find((f) => f.id === id) ?? []);
  const available = fields.filter((f) => !(f.id in values));

  const patch = (id: string, changes: Partial<CustomFieldEdit>) =>
    onChange({ ...values, [id]: { ...values[id], ...changes } });

  const remove = (id: string) => {
    onChange(Object.fromEntries(Object.entries(values).filter(([key]) => key !== id)));
    // The remove button disappears with its field, so give keyboard focus somewhere to land.
    // (By id: arceus's Select doesn't forward a ref.)
    document.getElementById(pickerId)?.focus();
  };

  return (
    <Stack gap={4}>
      <Select
        id={pickerId}
        className="lc-tbm-field-picker"
        label="Select custom fields"
        placeholder="Type and search for custom fields"
        size="sm"
        searchable
        openOnFocus={false}
        nothingFoundMessage={available.length === 0 ? 'All custom fields added' : 'No custom fields found'}
        data={available.map((f) => ({ value: f.id, label: f.label }))}
        value={null}
        searchValue={search}
        onSearchChange={setSearch}
        onChange={(id) => {
          if (id) onChange({ ...values, [id]: NEW_EDIT });
          setSearch('');
        }}
      />
      {added.map(({ id, label, options, levelLabels }) => (
        <div key={id} className="lc-tbm-field" role="group" aria-label={label}>
          <CascadingSelect
            className="lc-tbm-field-levels"
            showAllLevels
            label={label}
            levelLabels={levelLabels}
            options={options}
            path={values[id].path}
            onChange={(path) => patch(id, { path })}
          />
          <ActionIcon className="lc-tbm-field-remove" variant="subtle" color="gray" size={32} aria-label={`Remove ${label}`} onClick={() => remove(id)}>
            <TrashIcon size={18} />
          </ActionIcon>
          <div className="lc-tbm-field-overwrite">
            <Checkbox
              size="sm"
              label="Overwrite current data"
              checked={values[id].overwriteCurrent}
              onChange={(e) => patch(id, { overwriteCurrent: e.currentTarget.checked })}
            />
            <Checkbox
              size="sm"
              label="Overwrite if field is empty"
              checked={values[id].overwriteEmpty}
              onChange={(e) => patch(id, { overwriteEmpty: e.currentTarget.checked })}
            />
            {appliesNowhere(values[id]) && (
              <span className="lc-tbm-field-hint" role="status">
                Tick at least one, or this field won’t change.
              </span>
            )}
          </div>
        </div>
      ))}
    </Stack>
  );
}
