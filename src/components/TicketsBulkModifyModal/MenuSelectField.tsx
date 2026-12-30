import { useState } from 'react';
import { Menu } from '../Menu';
import { CheckIcon, ChevronDownIcon, Icon } from '../icons';
import '../TopNavBar/CreateTicketMenu.css'; // the shared look of a menu's search row

export interface MenuSelectOption {
  value: string;
  label: string;
}

interface MenuSelectFieldProps {
  /** For moving focus here. */
  id?: string;
  label: string;
  placeholder: string;
  options: readonly MenuSelectOption[];
  /** The chosen option's value; empty when nothing is. */
  value: string;
  onChange: (next: string) => void;
  searchable?: boolean;
  emptyText?: string;
  menuWidth?: number;
  className?: string;
}

/** A `NativeSelect`-styled field backed by a `Menu` popover instead of a real `<select>`, optionally searchable. */
export function MenuSelectField({
  id,
  label,
  placeholder,
  options,
  value,
  onChange,
  searchable = false,
  emptyText = 'No results found',
  menuWidth = 215,
  className,
}: MenuSelectFieldProps) {
  const [query, setQuery] = useState('');
  const shown = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));
  const text = options.find((o) => o.value === value)?.label ?? placeholder;

  return (
    <div className={`lc-select${className ? ` ${className}` : ''}`} data-size="sm" data-full-width>
      <span className="lc-select__label">{label}</span>
      <Menu
        ariaLabel={label}
        align="start"
        width={menuWidth}
        className="lc-create-ticket-menu"
        header={
          searchable && (
            <div className="lc-create-ticket-menu__search">
              <Icon name="search" />
              <input
                type="text"
                aria-label="Search options"
                placeholder="Search"
                value={query}
                ref={focusWhenShown}
                onChange={(e) => setQuery(e.currentTarget.value)}
              />
            </div>
          )
        }
        emptyState={<div className="lc-create-ticket-menu__empty">{emptyText}</div>}
        items={shown.map((o) => ({
          key: o.value,
          label: o.label,
          selected: o.value === value,
          trailingIcon: o.value === value ? <CheckIcon /> : undefined,
          onClick: () => {
            setQuery('');
            onChange(o.value);
          },
        }))}
        trigger={({ ref, onClick, open }) => (
          <div className="lc-select__control">
            <button
              ref={ref}
              id={id}
              type="button"
              className="lc-select__input lc-select__input--button"
              aria-label={`${label}: ${text}`}
              aria-haspopup="menu"
              aria-expanded={open}
              data-placeholder={!value || undefined}
              onClick={onClick}
            >
              {text}
            </button>
            <span className="lc-select__chevron" aria-hidden="true">
              <ChevronDownIcon />
            </span>
          </div>
        )}
      />
    </div>
  );
}

// The menu is hidden until it has been positioned, and a hidden field can't take focus.
function focusWhenShown(input: HTMLInputElement | null) {
  if (input) requestAnimationFrame(() => input.focus());
}
