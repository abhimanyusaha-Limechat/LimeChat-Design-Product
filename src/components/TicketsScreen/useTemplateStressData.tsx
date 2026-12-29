/**
 * Dev only: swaps the Templates the composer is given, so the template drawer can be seen against
 * worst-case data. The choice is kept in the URL as `?data=`. Production always gets the demo data.
 */
import { useState } from 'react';
import { StateSwitcher } from '../StateSwitcher';
import { type TemplateRowData } from '../TemplatesHomePage';
import { DEMO_TEMPLATES } from '../../data/templatesDemo';
import { HUGE_TEMPLATES, WORST_CASE_TEMPLATES } from '../../data/templatesWorstCase';

const DATASETS = [
  { id: 'demo', label: 'Demo data', rows: () => DEMO_TEMPLATES },
  { id: 'worst', label: 'Worst case', rows: () => WORST_CASE_TEMPLATES },
  { id: 'empty', label: 'No templates', rows: (): TemplateRowData[] => [] },
  { id: 'one', label: 'One template', rows: () => WORST_CASE_TEMPLATES.slice(0, 1) },
  { id: 'huge', label: '1,200 templates', rows: () => HUGE_TEMPLATES },
];

export function useTemplateStressData() {
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('data') ?? 'demo');
  if (!import.meta.env.DEV) return { rows: DEMO_TEMPLATES, switcher: null };

  const dataset = DATASETS.find((d) => d.id === id) ?? DATASETS[0];
  const change = (next: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('data', next);
    window.history.replaceState(window.history.state, '', url);
    setId(next);
  };
  return {
    rows: dataset.rows(),
    switcher: <StateSwitcher states={DATASETS} value={dataset.id} onChange={change} />,
  };
}
