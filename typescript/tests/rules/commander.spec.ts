import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../../src/deck.types';
import type { FormatLimits } from '../../src/formats';
import * as ruleCommander from '../../src/rules/commander';
import { card, deck } from '../deck.fixtures';

const limits: FormatLimits = { mainboard: { min: 100, max: 100 }, copies: 1, commander: true };
const legend = (name: string, overrides: Partial<DeckCard> = {}) =>
  card(name, { typeLine: 'Legendary Creature — Test', ...overrides });
const validate = (commanders: DeckCard[], formatLimits = limits) =>
  ruleCommander.validate(deck([], [], commanders), formatLimits);

describe('rules/commander', () => {
  it('skips formats without a commander', () => {
    expect(validate([], { mainboard: { min: 60 }, copies: 4 })).toEqual([]);
  });

  it('warns without a commander', () => {
    expect(validate([])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'warning',
        message: 'No commander',
      }),
    ]);
  });

  it.each([
    ['a legendary creature', legend('leader')],
    [
      'a legendary creature front face',
      legend('leader', { typeLine: 'Legendary Creature — Test // Legendary Planeswalker — Test' }),
    ],
    [
      '"can be your commander"',
      card('leader', {
        typeLine: 'Legendary Planeswalker — Test',
        oracleText: 'leader can be your commander.',
      }),
    ],
  ])('passes %s', (_, commander) => {
    expect(validate([commander])).toEqual([]);
  });

  it.each([
    ['a non-legendary creature', 'Creature — Test'],
    ['a legendary non-creature', 'Legendary Artifact'],
    ['a legendary back face only', 'Creature — Test // Legendary Creature — Test'],
  ])('errors on %s', (_, typeLine) => {
    expect(validate([card('leader', { typeLine })])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: 'Not a valid commander: leader',
        deckCardIds: ['leader'],
      }),
    ]);
  });

  it('errors on more than two commanders', () => {
    const commanders = [legend('a'), legend('b'), legend('c')];
    expect(validate(commanders)).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: '3 commanders, allows at most 2',
        deckCardIds: ['a', 'b', 'c'],
      }),
    ]);
  });

  it('errors on two commanders that are no pair', () => {
    expect(validate([legend('a'), legend('b')])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: "a and b can't be commanders together",
        deckCardIds: ['a', 'b'],
      }),
    ]);
  });

  it('counts the amount of a commander row', () => {
    expect(validate([legend('a', { amount: 2 })])).toEqual([
      expect.objectContaining({ message: "a and a can't be commanders together" }),
    ]);
  });
});
