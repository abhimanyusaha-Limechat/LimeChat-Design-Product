import { describe, expect, it } from 'vitest';
import { isPublicDomain, parseRegulators } from './regulators';

describe('parseRegulators', () => {
  it('splits a pasted list and reports what it left out', () => {
    expect(parseRegulators('Ombudsman.example, <desk@authority.example>; @cell.example\nnope a@b known.example', ['known.example'])).toEqual({
      added: ['ombudsman.example', 'desk@authority.example', 'cell.example'],
      duplicates: ['known.example'],
      invalid: ['nope', 'a@b'],
    });
  });

  it('adds an entry pasted twice once', () => {
    expect(parseRegulators('a.example a.example', [])).toEqual({ added: ['a.example'], duplicates: ['a.example'], invalid: [] });
  });

  it('finds nothing in blank text', () => {
    expect(parseRegulators(' \n ', [])).toEqual({ added: [], duplicates: [], invalid: [] });
  });
});

describe('isPublicDomain', () => {
  it('flags a public domain but not an address on it', () => {
    expect(isPublicDomain('gmail.com')).toBe(true);
    expect(isPublicDomain('officer@gmail.com')).toBe(false);
  });
});
