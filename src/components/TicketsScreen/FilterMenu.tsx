import { useState, type ReactNode } from 'react';
import { Menu } from '../Menu';
import { CheckIcon, ChevronDownIcon, Icon } from '../icons';
import '../TopNavBar/CreateTicketMenu.css'; // the shared look of a menu's search row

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
      className="lc-create-ticket-menu"
      closeOnItemClick={!multiple}
      header={
        searchable && (
          <div className="lc-create-ticket-menu__search">
            <Icon name="search" />
            <input
              type="text"
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder={`Search ${label.toLowerCase()}`}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
            />
          </div>
        )
      }
      emptyState={<div className="lc-create-ticket-menu__empty">No results found</div>}
      items={shown.map((option) => ({
        key: option,
        label: optionLabel(option),
        ...(multiple
          ? { checked: selected.includes(option) }
          : { selected: selected.includes(option), trailingIcon: selected.includes(option) ? <CheckIcon /> : undefined }),
        onClick: () => onPick(option),
      }))}
      trigger={({ ref, onClick, open }) => (
        <button
          ref={ref}
          type="button"
          className="lc-tf-field"
          aria-label={`${label}: ${summary}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={onClick}
        >
          {icon}
          <span className="lc-tf-field__text">{summary}</span>
          <ChevronDownIcon className="lc-tf-field__chevron" />
        </button>
      )}
    />
  );
}
