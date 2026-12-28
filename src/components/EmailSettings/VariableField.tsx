/** VariableField — a text input or text box with an "Insert variable" menu that inserts at the cursor. */
import { useRef } from 'react';
import { Button, Menu, TextInput, Textarea } from 'arceus';
import { Icon } from '../icons';
import { VARIABLE_GROUPS } from './autoMergeRules';

export interface VariableFieldProps {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Uses a text box this many lines tall. Omit for a single line. */
  rows?: number;
  /** Returned AI values, offered as `{{ai.<name>}}`. */
  aiNames?: string[];
}

export function VariableField({ ariaLabel, value, onChange, placeholder, rows, aiNames = [] }: VariableFieldProps) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const groups = [
    ...VARIABLE_GROUPS.map((g) => ({ label: g.label, variables: [...g.variables] as { token: string; label: string }[] })),
    ...(aiNames.length > 0 ? [{ label: 'AI values', variables: aiNames.map((name) => ({ token: `ai.${name}`, label: name })) }] : []),
  ];

  const insert = (token: string) => {
    const start = ref.current?.selectionStart ?? value.length;
    const end = ref.current?.selectionEnd ?? start;
    const text = `{{${token}}}`;
    onChange(value.slice(0, start) + text + value.slice(end));
    // After the menu has closed and the new value has rendered, carry on typing after the variable.
    window.setTimeout(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const field = { ref, value, placeholder, 'aria-label': ariaLabel };
  return (
    <div className="lc-es__variable-field" data-multiline={rows ? true : undefined}>
      {rows ? (
        <Textarea {...field} autosize minRows={rows} maxRows={18} onChange={(e) => onChange(e.currentTarget.value)} />
      ) : (
        <TextInput {...field} onChange={(e) => onChange(e.currentTarget.value)} />
      )}
      <Menu position={rows ? 'bottom-start' : 'bottom-end'} width={260} withinPortal>
        <Menu.Target>
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            leftSection={<Icon name="code" width={14} height={14} />}
            aria-label={`Insert variable in ${ariaLabel}`}
          >
            Insert variable
          </Button>
        </Menu.Target>
        <Menu.Dropdown className="lc-es__variable-menu lc-scrollbar-thin">
          {groups.map((group) => (
            <div key={group.label} role="group" aria-label={group.label}>
              <Menu.Label>{group.label}</Menu.Label>
              {group.variables.map((v) => (
                <Menu.Item key={v.token} onClick={() => insert(v.token)}>{v.label}</Menu.Item>
              ))}
            </div>
          ))}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
