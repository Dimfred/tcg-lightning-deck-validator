import { describe, expect, it } from 'bun:test';
import { Rules } from '../src/rules';
import { card, deck } from './deck.fixtures';

const legal = { legalities: { pauper: 'legal' } } as const;

describe('Rules.validate', () => {
  it('groups printings across mainboard and sideboard before counting copies', () => {
    const mainboard = [card('bolt', { ...legal, id: 'bolt-a', amount: 60 })];
    const sideboard = [card('bolt', { ...legal, id: 'bolt-b', amount: 2 })];
    expect(new Rules(deck(mainboard, sideboard)).validate('pauper')).toEqual([
      expect.objectContaining({
        ruleId: 'copy-limit',
        message: '62 / 4 copies of bolt',
        deckCardIds: ['bolt-a', 'bolt-b'],
      }),
    ]);
  });

  it('groups a reversible printing with the card by oracle id', () => {
    const vents = { ...legal, oracleId: 'vents', typeLine: 'Land' };
    const mainboard = [
      card('Steam Vents', { ...vents, id: 'vents-a', amount: 3 }),
      card('Steam Vents // Steam Vents', { ...vents, id: 'vents-b', amount: 2 }),
      card('mountain', { ...legal, typeLine: 'Basic Land — Mountain', amount: 55 }),
    ];
    expect(new Rules(deck(mainboard)).validate('pauper')).toEqual([
      expect.objectContaining({
        ruleId: 'copy-limit',
        message: '5 / 4 copies of Steam Vents',
        deckCardIds: ['vents-a', 'vents-b'],
      }),
    ]);
  });

  it('groups the commander section with the deck', () => {
    const commander = [card('bolt', { ...legal, id: 'bolt-a' })];
    const mainboard = [card('bolt', { ...legal, id: 'bolt-b', amount: 59 })];
    expect(new Rules(deck(mainboard, [], commander)).validate('pauper')).toEqual([
      expect.objectContaining({ ruleId: 'copy-limit', deckCardIds: ['bolt-a', 'bolt-b'] }),
    ]);
  });

  it('groups the companion section with the deck', () => {
    const mainboard = [card('lurrus', { ...legal, id: 'lurrus-a', amount: 60 })];
    const companion = [
      card('lurrus', { ...legal, id: 'lurrus-b', oracleText: 'Companion — Test condition.' }),
    ];
    expect(new Rules(deck(mainboard, [], [], companion)).validate('pauper')).toEqual([
      expect.objectContaining({ ruleId: 'copy-limit', deckCardIds: ['lurrus-a', 'lurrus-b'] }),
    ]);
  });

  it('reports one legality issue per name with every printing', () => {
    const banned = { legalities: { pauper: 'banned' } } as const;
    const mainboard = [
      card('probe', { ...banned, id: 'probe-a' }),
      card('mountain', { ...legal, typeLine: 'Basic Land — Mountain', amount: 59 }),
    ];
    const sideboard = [card('probe', { ...banned, id: 'probe-b' })];
    expect(new Rules(deck(mainboard, sideboard)).validate('pauper')).toEqual([
      expect.objectContaining({ ruleId: 'legality', deckCardIds: ['probe-a', 'probe-b'] }),
    ]);
  });

  it('runs legality, size, then copies', () => {
    const banned = { legalities: { pauper: 'banned' } } as const;
    const result = new Rules(deck([card('probe', { ...banned, amount: 5 })])).validate('pauper');
    expect(result.map((issue) => issue.ruleId)).toEqual([
      'legality',
      'mainboard-size',
      'copy-limit',
    ]);
  });
});
