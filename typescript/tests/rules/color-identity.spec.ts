import { describe, expect, it } from 'bun:test';
import type { FormatLimits } from '../../src/formats';
import * as ruleColorIdentity from '../../src/rules/color-identity';
import { card, group } from '../deck.fixtures';

const limits: FormatLimits = { mainboard: { min: 100, max: 100 }, copies: 1, commander: true };
const boros = [
  card('red leader', { colorIdentity: ['R'] }),
  card('white partner', { colorIdentity: ['W'] }),
];

describe('rules/color-identity', () => {
  it('skips formats without a commander', () => {
    const blue = group('blue', { colorIdentity: ['U'] });
    expect(
      ruleColorIdentity.validate([blue], boros, { mainboard: { min: 60 }, copies: 4 }),
    ).toEqual([]);
  });

  it('skips a deck without a commander', () => {
    expect(
      ruleColorIdentity.validate([group('blue', { colorIdentity: ['U'] })], [], limits),
    ).toEqual([]);
  });

  it('passes cards inside the combined identity of all commanders', () => {
    const groups = [
      group('colorless', { colorIdentity: [] }),
      group('boros', { colorIdentity: ['R', 'W'] }),
    ];
    expect(ruleColorIdentity.validate(groups, boros, limits)).toEqual([]);
  });

  it('errors on a card outside the identity', () => {
    const izzet = group('izzet', { colorIdentity: ['U', 'R'] });
    expect(ruleColorIdentity.validate([izzet], boros, limits)).toEqual([
      expect.objectContaining({
        ruleId: 'color-identity',
        severity: 'error',
        message: 'Outside the commander color identity: izzet',
        deckCardIds: ['izzet'],
      }),
    ]);
  });
});
