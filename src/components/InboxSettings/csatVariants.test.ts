import { describe, expect, it } from 'vitest';
import {
  builtInContent,
  contentErrors,
  defaultLabels,
  emptyLabels,
  fillEmpty,
  titleMax,
  trimContent,
  variantErrors,
  variantStatus,
  type CsatVariant,
} from './csatVariants';

const fields = [{ id: 'lang', name: 'Language', options: [{ id: 'hi', label: 'Hindi' }, { id: 'ta', label: 'Tamil' }] }];
const csat = { enabled: true, format: 'embedded' as const, ratingScale: '5' as const };

const variant = (patch: Partial<CsatVariant> = {}): CsatVariant => ({
  id: 'v1',
  name: 'Hindi',
  on: true,
  fieldId: 'lang',
  optionId: 'hi',
  scale: '5',
  message: 'Rate us',
  reminderMessage: 'Please rate us',
  feedbackPrompt: 'Tell us more',
  thankYou: 'Thanks',
  labels: defaultLabels('5'),
  ...patch,
});

describe('contentErrors', () => {
  it('accepts the defaults on every scale', () => {
    for (const scale of ['2', '3', '5'] as const)
      expect(contentErrors(variant({ labels: defaultLabels(scale) }), scale, 'whatsapp')).toEqual({});
  });

  it('asks for descriptions and list texts only for WhatsApp five-point lists', () => {
    const labels = { ...emptyLabels('5'), ratings: Object.fromEntries(Object.entries(defaultLabels('5').ratings).map(([k, v]) => [k, { ...v, description: '' }])) };
    expect(contentErrors(variant({ labels }), '5', 'website')).toEqual({});
    expect(Object.keys(contentErrors(variant({ labels }), '5', 'whatsapp'))).toContain('listButton');
    expect(Object.keys(contentErrors(variant({ labels }), '5', 'whatsapp'))).toContain('description-3');
  });

  it('rejects repeated titles, variables in labels and a question that variables push over the limit', () => {
    const labels = defaultLabels('2');
    labels.ratings['1'] = { title: 'good', description: 'x' };
    expect(contentErrors(variant({ labels }), '2', 'website')['title-1']).toMatch(/different/);
    labels.ratings['1'] = { title: '{{agent_name}}', description: 'x' };
    expect(contentErrors(variant({ labels }), '2', 'website')['title-1']).toMatch(/variables/);
    expect(contentErrors(variant({ message: `${'a'.repeat(923)}{{agent_name}}` }), '5', 'website').message).toMatch(/Too long/);
  });
});

describe('variantErrors', () => {
  it('rejects a name or a live option another variant already has', () => {
    const errors = variantErrors(variant({ id: 'v2', name: ' hindi ' }), [variant()], 'whatsapp', fields);
    expect(Object.keys(errors).sort()).toEqual(['name', 'option']);
  });

  it('lets a variant that is off share an option', () => {
    expect(variantErrors(variant({ id: 'v2', name: 'Other', on: false }), [variant()], 'whatsapp', fields)).toEqual({});
  });
});

describe('edge cases', () => {
  const other = [{ id: 'issue', name: 'Issue', options: [{ id: 'p', label: 'Payment' }] }];

  it('caps five-point titles at the button limit on Messenger and Instagram', () => {
    expect([titleMax('5', 'whatsapp'), titleMax('5', 'facebook'), titleMax('5', 'instagram'), titleMax('3', 'whatsapp')]).toEqual([24, 20, 20, 20]);
  });

  it('rejects unknown and half-typed variables', () => {
    expect(contentErrors(variant({ message: 'Hi {{first_name}}' }), '5', 'website').message).toMatch(/isn't a variable/);
    expect(contentErrors(variant({ thankYou: 'Bye {{agent_name}' }), '5', 'website').thankYou).toMatch(/braces/);
    expect(contentErrors(variant({ thankYou: 'Bye {{ agent_name }}' }), '5', 'website')).toEqual({});
  });

  it('lets the Default CSAT leave fields empty, but not clash with a built-in title', () => {
    const optional = { optional: true, fallback: defaultLabels('5') };
    expect(contentErrors(variant({ message: '', thankYou: '', labels: emptyLabels('5') }), '5', 'whatsapp', optional)).toEqual({});
    const labels = emptyLabels('5');
    labels.ratings['1'] = { title: 'good', description: '' };
    expect(contentErrors(variant({ labels }), '5', 'website', optional)['title-1']).toMatch(/different/);
  });

  it('keeps variants that are on to one field that exists', () => {
    const both = [...fields, ...other];
    expect(variantErrors(variant({ id: 'v2', name: 'B', fieldId: 'issue', optionId: 'p' }), [variant()], 'website', both).field).toMatch(/Turn it off/);
    expect(variantErrors(variant({ fieldId: 'gone', optionId: 'x' }), [], 'website', fields)).toHaveProperty('field');
  });

  it('cannot be switched on while CSAT is link-based', () => {
    expect(variantStatus(variant({ on: false }), [], { ...csat, format: 'link' }, fields).blocked).toMatch(/Embedded/);
  });

  it('fills only the empty fields and trims pasted text', () => {
    const filled = fillEmpty(variant({ message: 'mine', thankYou: '  ' }), builtInContent('5'));
    expect([filled.message, filled.thankYou]).toEqual(['mine', 'Thank you for your valuable feedback']);
    expect(trimContent(variant({ message: ' hello\n' })).message).toBe('hello');
  });
});

describe('variantStatus', () => {
  it('describes a healthy variant', () => {
    expect(variantStatus(variant(), [], csat, fields)).toEqual({ condition: 'Language = Hindi', needsUpdate: false, notSent: '', blocked: '' });
  });

  it('flags a removed option, a changed scale and a link-based inbox', () => {
    expect(variantStatus(variant({ optionId: 'gone' }), [], csat, fields)).toMatchObject({ condition: 'Option removed', notSent: expect.stringMatching(/condition/), blocked: expect.stringMatching(/another condition/) });
    expect(variantStatus(variant({ on: false, scale: '3' }), [], csat, fields)).toMatchObject({ needsUpdate: true, blocked: expect.stringMatching(/scale/) });
    expect(variantStatus(variant(), [], { ...csat, format: 'link' }, fields).notSent).toMatch(/Embedded/);
  });

  it('blocks switching on an option that is already taken', () => {
    expect(variantStatus(variant({ id: 'v2', on: false }), [variant()], csat, fields).blocked).toBe('Hindi already uses this option.');
  });
});
