import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../../src/deck.types';
import type { FormatLimits } from '../../src/formats';
import * as ruleCompanion from '../../src/rules/companion';
import { card, deck } from '../deck.fixtures';

const pauper: FormatLimits = { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 };

const companion = (name: string, overrides: Partial<DeckCard> = {}) =>
  card(name, {
    oracleText:
      'Companion — Each permanent card in your starting deck has mana value 2 or less. (If this card is your chosen companion, you may put it into your hand from outside the game for {3} as a sorcery.)\nLifelink',
    ...overrides,
  });
const validate = (companions: DeckCard[]) =>
  ruleCompanion.validate(deck([], [], [], companions), pauper);

describe('rules/companion', () => {
  it('passes without a companion', () => {
    expect(validate([])).toEqual([]);
  });

  it('passes one card with companion', () => {
    expect(validate([companion('lurrus')])).toEqual([]);
  });

  it('errors on a card without companion', () => {
    expect(validate([card('bolt')])).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        severity: 'error',
        message: 'Not a companion: bolt',
        deckCardIds: ['bolt'],
      }),
    ]);
  });

  it('errors on a companion banned as companion in the format', () => {
    const limits: FormatLimits = {
      mainboard: { min: 100 },
      copies: 1,
      bannedAsCompanion: ['Lutri, the Spellchaser'],
    };
    const lutri = companion('Lutri, the Spellchaser');
    expect(ruleCompanion.validate(deck([], [], [], [lutri]), limits)).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        message: 'Banned as companion: Lutri, the Spellchaser',
        deckCardIds: ['Lutri, the Spellchaser'],
      }),
    ]);
  });

  it('errors on more than one companion', () => {
    expect(validate([companion('lurrus'), companion('jegantha', { amount: 2 })])).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        severity: 'error',
        message: '3 companions, allows at most 1',
        deckCardIds: ['lurrus', 'jegantha'],
      }),
    ]);
  });
});
