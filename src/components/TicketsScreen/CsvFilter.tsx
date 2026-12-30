import { useRef, useState } from 'react';
import { ActionIcon, UnstyledButton } from 'arceus';
import { CloseIcon, Icon } from '../icons';
import { parseTicketIds, type TicketFilters } from './ticketFilters';

interface CsvFilterProps {
  value: TicketFilters['csv'];
  onChange: (value: TicketFilters['csv']) => void;
}

/** Narrows the list to the ticket IDs in an uploaded CSV. The file is read in the browser and goes nowhere. */
export function CsvFilter({ value, onChange }: CsvFilterProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const read = async (file: File) => {
    try {
      const ids = parseTicketIds(await file.text());
      setError(ids.size === 0 ? `No ticket IDs found in ${file.name}.` : '');
      if (ids.size > 0) onChange({ fileName: file.name, ids });
    } catch {
      setError(`Couldn’t read ${file.name}. Try again.`);
    }
  };

  return (
    <>
      <div className="lc-tf-csv">
        <UnstyledButton className="lc-tf-field" onClick={() => inputRef.current?.click()}>
          <Icon name="upload" />
          <span className="lc-tf-field__text">{value ? `${value.fileName} (${value.ids.size})` : 'Upload CSV of IDs'}</span>
        </UnstyledButton>
        {value && (
          <ActionIcon
            variant="subtle"
            color="gray"
            size={32}
            aria-label="Remove CSV"
            onClick={() => {
              setError('');
              onChange(null);
            }}
          >
            <CloseIcon size={16} />
          </ActionIcon>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV of ticket IDs"
        hidden
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = ''; // so picking the same file again still counts as a change
          if (file) void read(file);
        }}
      />
      {error && (
        <p className="lc-tf-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
