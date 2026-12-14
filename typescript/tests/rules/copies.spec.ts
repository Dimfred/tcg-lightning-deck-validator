import { describe, expect, it } from 'bun:test';
import type { FormatLimits } from '../../src/formats';
import * as ruleCopies from '../../src/rules/copies';
import { group } from '../deck.fixtures';

const limits: FormatLimits = { mainboard: { min: 60 }, copies: 4 };

describe('rules/copies', () => {
  it('passes at the limit', () => {
    expect(ruleCopies.validate([group('bolt', { amount: 4 })], limits)).toEqual([]);
  });

  it('errors above the limit with the ids of the group', () => {
    expect(ruleCopies.validate([group('bolt', { amount: 5 })], limits)).toEqual([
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
    expect(ruleCopies.validate([group('unlimited', { ...overrides, amount: 30 })], limits)).toEqual(
      [],
    );
  });

  it.each([
    ['up to seven cards', 7],
    ['up to nine cards', 9],
    ['up to two cards', 2],
    ['only one card', 1],
  ])('allows "%s" exactly %i copies', (phrase, allowance) => {
    const oracleText = `A deck can have ${phrase} named Test Card.`;
    const atLimit = [group('test', { oracleText, amount: allowance })];
    const overLimit = [group('test', { oracleText, amount: allowance + 1 })];

    expect(ruleCopies.validate(atLimit, limits)).toEqual([]);
    expect(ruleCopies.validate(overLimit, limits)).toHaveLength(1);
  });

  it('limits non-basic lands', () => {
    expect(
      ruleCopies.validate([group('dune', { typeLine: 'Land', amount: 5 })], limits),
    ).toHaveLength(1);
  });
});
