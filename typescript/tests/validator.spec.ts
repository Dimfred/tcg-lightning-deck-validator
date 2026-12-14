import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../src/deck.types';
import { DeckValidationIssue } from '../src/issue';
import { TCGLightningDeckValidator } from '../src/validator';

const card = (
  name: string,
  amount: number,
  pauper: DeckCard['legalities']['pauper'],
): DeckCard => ({
  id: name,
  name,
  amount,
  typeLine: 'Instant',
  oracleText: null,
  legalities: { pauper },
});

describe('TCGLightningDeckValidator.supports', () => {
  it('knows pauper', () => {
    expect(TCGLightningDeckValidator.supports('pauper')).toBe(true);
  });

  it.each(['Pauper', 'commander', '', 'toString'])('rejects %p', (format) => {
    expect(TCGLightningDeckValidator.supports(format)).toBe(false);
  });
});

describe('TCGLightningDeckValidator.validate', () => {
  const validator = new TCGLightningDeckValidator('pauper');

  it('passes a legal pauper deck', () => {
    const mountain = { ...card('mountain', 56, 'legal'), typeLine: 'Basic Land — Mountain' };
    const deck = { mainboard: [card('bolt', 4, 'legal'), mountain], sideboard: [] };
    expect(validator.validate(deck)).toEqual([]);
  });

  it('returns DeckValidationIssue instances', () => {
    const deck = { mainboard: [card('probe', 5, 'banned')], sideboard: [] };
    const issues = validator.validate(deck);
    expect(issues).toHaveLength(3);
    expect(issues.every((issue) => issue instanceof DeckValidationIssue)).toBe(true);
  });
});
