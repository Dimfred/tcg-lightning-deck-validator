import { describe, expect, it } from 'bun:test';
import type { Deck, DeckCard } from '../src/Deck.types';
import { deckRulesUtils } from '../src/DeckRules.utils';

const card = (name: string, overrides: Partial<DeckCard> = {}): DeckCard => ({
  id: name,
  oracleId: name,
  name,
  amount: 1,
  typeLine: 'Creature — Test',
  oracleText: null,
  legalities: {},
  ...overrides,
});

const deck = (mainboard: DeckCard[], sideboard: DeckCard[] = []): Deck => ({
  mainboard,
  sideboard,
});

describe('deckRulesUtils.mainboardSize', () => {
  const rule = deckRulesUtils.mainboardSize(60);

  it('warns below the minimum', () => {
    expect(rule(deck([card('bolt', { amount: 59 })]))).toEqual([
      expect.objectContaining({ ruleId: 'mainboard-size', severity: 'warning' }),
    ]);
  });

  it.each([60, 250])('passes %i cards without a maximum', (amount) => {
    expect(rule(deck([card('bolt', { amount })]))).toEqual([]);
  });

  it('errors above the maximum', () => {
    const limited = deckRulesUtils.mainboardSize(60, 60);
    expect(limited(deck([card('bolt', { amount: 61 })]))).toEqual([
      expect.objectContaining({ ruleId: 'mainboard-size', severity: 'error' }),
    ]);
  });

  it('ignores the sideboard', () => {
    const result = rule(deck([card('bolt', { amount: 58 })], [card('bolt', { amount: 2 })]));
    expect(result).toHaveLength(1);
  });
});

describe('deckRulesUtils.sideboardSize', () => {
  const rule = deckRulesUtils.sideboardSize(15);

  it('passes at the maximum, mainboard not counted', () => {
    const result = rule(deck([card('bolt', { amount: 60 })], [card('bolt', { amount: 15 })]));
    expect(result).toEqual([]);
  });

  it('errors above the maximum', () => {
    expect(rule(deck([], [card('bolt', { amount: 16 })]))).toEqual([
      expect.objectContaining({ ruleId: 'sideboard-size', severity: 'error' }),
    ]);
  });
});

describe('deckRulesUtils.copyLimit', () => {
  const rule = deckRulesUtils.copyLimit(4);

  it('passes at the limit', () => {
    expect(rule(deck([card('bolt', { amount: 4 })]))).toEqual([]);
  });

  it('sums printings across mainboard and sideboard', () => {
    const mainboard = [card('bolt-a', { oracleId: 'bolt', amount: 3 })];
    const sideboard = [card('bolt-b', { oracleId: 'bolt', amount: 2 })];
    expect(rule(deck(mainboard, sideboard))).toEqual([
      expect.objectContaining({ ruleId: 'copy-limit', deckCardIds: ['bolt-a', 'bolt-b'] }),
    ]);
  });

  it.each([
    { typeLine: 'Basic Land — Forest' },
    { typeLine: 'Basic Snow Land — Island' },
    { oracleText: 'A deck can have any number of cards named Test Rats.' },
  ])('allows any number for %j', (overrides) => {
    expect(rule(deck([card('unlimited', { ...overrides, amount: 30 })]))).toEqual([]);
  });

  it.each([
    ['up to seven cards', 7],
    ['up to nine cards', 9],
    ['up to two cards', 2],
    ['only one card', 1],
  ])('allows "%s" exactly %i copies', (phrase, allowance) => {
    const oracleText = `A deck can have ${phrase} named Test Card.`;
    expect(rule(deck([card('test', { oracleText, amount: allowance })]))).toEqual([]);
    expect(rule(deck([card('test', { oracleText, amount: allowance + 1 })]))).toHaveLength(1);
  });

  it('limits non-basic lands', () => {
    expect(rule(deck([card('dune', { typeLine: 'Land', amount: 5 })]))).toHaveLength(1);
  });
});

describe('deckRulesUtils.legality', () => {
  const rule = deckRulesUtils.legality('pauper');

  it.each(['legal', 'restricted'] as const)('passes %s cards', (status) => {
    expect(rule(deck([card('bolt', { legalities: { pauper: status } })]))).toEqual([]);
  });

  it.each([
    ['banned', 'Banned: bolt'],
    ['not_legal', 'Not legal: bolt'],
  ] as const)('flags %s cards', (status, message) => {
    expect(rule(deck([card('bolt', { legalities: { pauper: status } })]))).toEqual([
      expect.objectContaining({ ruleId: 'legality', severity: 'error', message }),
    ]);
  });

  it('treats a missing legality as not legal', () => {
    expect(rule(deck([card('bolt')]))).toHaveLength(1);
  });

  it('checks the sideboard', () => {
    const banned = card('bolt', { legalities: { pauper: 'banned' } });
    expect(rule(deck([], [banned]))).toEqual([expect.objectContaining({ deckCardIds: ['bolt'] })]);
  });
});
