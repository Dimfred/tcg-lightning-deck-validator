import { describe, expect, it } from 'bun:test';
import type { DeckCardGroup } from '../../src/deck.types';
import type { FormatLimits } from '../../src/formats';
import * as ruleCopies from '../../src/rules/copies';
import { group } from '../deck.fixtures';

const limits: FormatLimits = { mainboard: { min: 60 }, copies: 4 };
const validate = (groups: DeckCardGroup[], formatLimits = limits) =>
  ruleCopies.validate(groups, formatLimits, 'vintage');

describe('rules/copies', () => {
  it('passes at the limit', () => {
    expect(validate([group('bolt', { amount: 4 })], limits)).toEqual([]);
  });

  it('errors above the limit with the ids of the group', () => {
    expect(validate([group('bolt', { amount: 5 })], limits)).toEqual([
      expect.objectContaining({
        ruleId: 'copy-limit',
        severity: 'error',
        message: '5 / 4 copies of bolt',
        deckCardIds: ['bolt'],
      }),
    ]);
  });

  it.each([
    { typeLine: 'Basic Land — Forest' },
    { typeLine: 'Basic Snow Land — Island' },
    { oracleText: 'A deck can have any number of cards named Test Rats.' },
  ])('allows any number for %j', (overrides) => {
    expect(validate([group('unlimited', { ...overrides, amount: 30 })], limits)).toEqual([]);
  });

  it.each([
    ['only one card', 1],
    ['up to two cards', 2],
    ['up to three cards', 3],
    ['up to four cards', 4],
    ['up to five cards', 5],
    ['up to six cards', 6],
    ['up to seven cards', 7],
    ['up to eight cards', 8],
    ['up to nine cards', 9],
  ])('allows "%s" exactly %i copies, whatever the format limit', (phrase, allowance) => {
    const noCopies: FormatLimits = { ...limits, copies: 0 };
    const oracleText = `A deck can have ${phrase} named Test Card.`;
    const atLimit = [group('test', { oracleText, amount: allowance })];
    const overLimit = [group('test', { oracleText, amount: allowance + 1 })];

    expect(validate(atLimit, noCopies)).toEqual([]);
    expect(validate(overLimit, noCopies)).toHaveLength(1);
  });

  it('allows nine Nazgûl in a singleton format', () => {
    const singleton: FormatLimits = { ...limits, copies: 1 };
    const nazgul = {
      typeLine: 'Creature — Wraith Knight',
      oracleText:
        'Deathtouch\nWhen Nazgûl enters the battlefield, the Ring tempts you.\nWhenever the Ring tempts you, put a +1/+1 counter on each Wraith you control.\nA deck can have up to nine cards named Nazgûl.',
    };

    expect(validate([group('Nazgûl', { ...nazgul, amount: 9 })], singleton)).toEqual([]);
    expect(validate([group('Nazgûl', { ...nazgul, amount: 10 })], singleton)).toEqual([
      expect.objectContaining({ message: '10 / 9 copies of Nazgûl' }),
    ]);
  });

  it('allows one copy of a card restricted in the format', () => {
    const restricted = { legalities: { vintage: 'restricted' } } as const;
    expect(validate([group('Sol Ring', { ...restricted, amount: 1 })])).toEqual([]);
    expect(validate([group('Sol Ring', { ...restricted, amount: 2 })])).toEqual([
      expect.objectContaining({ message: '2 / 1 copies of Sol Ring' }),
    ]);
  });

  it('ignores a restriction in another format', () => {
    const legalities = { vintage: 'legal', duel: 'restricted' } as const;
    expect(validate([group('Test Card', { legalities, amount: 4 })])).toEqual([]);
  });

  it('limits non-basic lands', () => {
    expect(validate([group('dune', { typeLine: 'Land', amount: 5 })], limits)).toHaveLength(1);
  });
});
