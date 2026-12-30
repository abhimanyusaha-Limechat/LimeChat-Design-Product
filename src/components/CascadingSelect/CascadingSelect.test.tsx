import { useState } from 'react';
import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CascadingSelect, type CascadingOption } from './CascadingSelect';

const OPTIONS: CascadingOption[] = [
  { value: 'a', label: 'A', children: [{ value: 'a1', label: 'A1' }] },
  { value: 'b', label: 'B' },
];

function Harness({ showAllLevels }: { showAllLevels?: boolean }) {
  const [path, setPath] = useState<string[]>([]);
  return <CascadingSelect label="Category" options={OPTIONS} path={path} onChange={setPath} showAllLevels={showAllLevels} />;
}
const levels = () => screen.getAllByRole('combobox');
const pick = (option: string) => userEvent.selectOptions(levels()[0], option);

it('shows a level only once the one above has options for it', async () => {
  render(<Harness />);
  expect(levels()).toHaveLength(1);
  await pick('A');
  expect(levels()).toHaveLength(2);
  await pick('B');
  expect(levels()).toHaveLength(1);
});

it('with every level shown, says so when a choice has nothing beneath it', async () => {
  render(<Harness showAllLevels />);
  expect(levels()[1]).toBeDisabled();
  await pick('B');
  expect(levels()[1]).toBeDisabled();
  expect(levels()[1]).toHaveDisplayValue('No options');
});
