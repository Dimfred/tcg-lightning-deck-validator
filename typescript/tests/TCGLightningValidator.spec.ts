import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../src/Deck.types';
import { TCGLightningValidator } from '../src/TCGLightningValidator';

const card = (
  name: string,
  amount: number,
  pauper: DeckCard['legalities']['pauper'],
): DeckCard => ({
  id: name,
  oracleId: name,
  name,
  amount,
  typeLine: 'Instant',
  oracleText: null,
  legalities: { pauper },
});

describe('TCGLightningValidator.supports', () => {
  it('knows pauper', () => {
    expect(TCGLightningValidator.supports('pauper')).toBe(true);
  });

  it.each(['Pauper', 'commander', '', 'toString'])('rejects %p', (format) => {
    expect(TCGLightningValidator.supports(format)).toBe(false);
  });
});

describe('TCGLightningValidator.validate', () => {
  const validator = new TCGLightningValidator('pauper');

  it('passes a legal pauper deck', () => {
    const mountain = { ...card('mountain', 56, 'legal'), typeLine: 'Basic Land — Mountain' };
    const deck = { mainboard: [card('bolt', 4, 'legal'), mountain], sideboard: [] };
    expect(validator.validate(deck)).toEqual([]);
  });

  it('reports legality first, then the format rules', () => {
    const deck = { mainboard: [card('probe', 5, 'banned')], sideboard: [] };
    expect(validator.validate(deck).map((issue) => issue.ruleId)).toEqual([
      'legality',
      'mainboard-size',
      'copy-limit',
    ]);
  });
});
