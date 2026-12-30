import { useState, type ReactNode } from 'react';
import { TextInput, UnstyledButton } from 'arceus';
import { Menu } from '../Menu';
import { CheckIcon, ChevronDownIcon, Icon } from '../icons';

interface FilterMenuProps<T extends string> {
  /** Names the filter for screen readers; sighted users see `summary`. */
  label: string;
  /** What the closed dropdown shows, e.g. "All inboxes". */
  summary: string;
  icon?: ReactNode;
  options: readonly T[];
  /** Shown instead of the option's own text. */
  optionLabel?: (option: T) => string;
  selected: readonly T[];
  onPick: (option: T) => void;
  /** Stays open so several can be picked. */
  multiple?: boolean;
  searchable?: boolean;
}

/** One dropdown of the Advanced Conversation Filters. */
export function FilterMenu<T extends string>({
  label,
  summary,
  icon,
  options,
  optionLabel = (option) => option,
  selected,
  onPick,
  multiple = false,
  searchable = false,
}: FilterMenuProps<T>) {
  const [query, setQuery] = useState('');
  const shown = options.filter((option) => optionLabel(option).toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Menu
      ariaLabel={label}
      align="start"
      width={220}
      className="lc-tf-menu"
      closeOnItemClick={!multiple}
      header={
        searchable && (
          <TextInput
            className="lc-tf-menu__search"
            data-mantine-stop-propagation // Escape here closes this menu, not the modal around it
            leftSection={<Icon name="search" size={14} />}
            aria-label={`Search ${label.toLowerCase()}`}
            placeholder={`Search ${label.toLowerCase()}`}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
          />
        )
      }
      emptyState={<div className="lc-tf-menu__empty">No results found</div>}
      items={shown.map((option) => ({
        key: option,
        label: optionLabel(option),
        selected: selected.includes(option),
        trailingIcon: selected.includes(option) ? <CheckIcon /> : undefined,
        onClick: () => onPick(option),
      }))}
      trigger={() => (
        <UnstyledButton className="lc-tf-field" aria-label={`${label}: ${summary}`}>
          {icon}
          <span className="lc-tf-field__text">{summary}</span>
          <ChevronDownIcon className="lc-tf-field__chevron" />
        </UnstyledButton>
      )}
    />
  );
}
