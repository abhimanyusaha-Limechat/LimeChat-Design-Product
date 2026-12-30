import type { ReactNode } from 'react';
import { Button } from '../../Button';
import { Icon } from '../../icons';
import { rupees, type Period, type Suggestion } from '../../../data/marketingHomeDemo';

/** What every homepage direction gets from the page. */
export interface OptionProps {
  period: Period;
  title: string;
  /** The period tabs, copy button and its status, for each direction to place. */
  controls: ReactNode;
  onOpen: (item: string) => void;
}

export const range = (s: Suggestion) => `${rupees(s.revenueLow)} – ${rupees(s.revenueHigh)}`;

/** A name, an amount and its bar. The full track is `total`, so bars compare across lists that share it. */
export function BarRow({ label, amount, total }: { label: string; amount: number; total: number }) {
  return (
    <li className="lc-mho-bar">
      <span>{label}</span>
      <span>{rupees(amount)}</span>
      <i aria-hidden="true">
        <b style={{ width: `${total > 0 ? (amount / total) * 100 : 0}%` }} />
      </i>
    </li>
  );
}

/** The page's lead action while the wallet is low, a quiet one otherwise. */
export function AddFunds({ low }: { low: boolean }) {
  return (
    <Button size="xs" variant={low ? 'filled' : 'outline'} onClick={() => alert('Add funds')}>
      Add funds
    </Button>
  );
}

export function WarningIcon() {
  return <Icon name="alert-triangle" size={16} />;
}
