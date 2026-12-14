import { describe, expect, it } from 'bun:test';
import * as ruleLegality from '../../src/rules/legality';
import { group } from '../deck.fixtures';

describe('rules/legality', () => {
  it.each(['legal', 'restricted'] as const)('passes %s cards', (status) => {
    const groups = [group('bolt', { legalities: { pauper: status } })];
    expect(ruleLegality.validate(groups, 'pauper')).toEqual([]);
  });

  it.each([
    ['banned', 'Banned: bolt'],
    ['not_legal', 'Not legal: bolt'],
  ] as const)('flags %s cards', (status, message) => {
    const groups = [group('bolt', { legalities: { pauper: status } })];
    expect(ruleLegality.validate(groups, 'pauper')).toEqual([
      expect.objectContaining({
        ruleId: 'legality',
        severity: 'error',
        message,
        deckCardIds: ['bolt'],
      }),
    ]);
  });

  it('treats a missing legality as not legal', () => {
    expect(ruleLegality.validate([group('bolt')], 'pauper')).toHaveLength(1);
  });

  describe('banned only', () => {
    const bannedOnly = new Set(['leader']);

    it('skips a not legal card', () => {
      const groups = [group('leader', { legalities: { paupercommander: 'not_legal' } })];
      expect(ruleLegality.validate(groups, 'paupercommander', bannedOnly)).toEqual([]);
    });

    it('flags a banned card', () => {
      const groups = [group('leader', { legalities: { paupercommander: 'banned' } })];
      expect(ruleLegality.validate(groups, 'paupercommander', bannedOnly)).toEqual([
        expect.objectContaining({ message: 'Banned: leader' }),
      ]);
    });

    it('still flags other not legal cards', () => {
      const groups = [group('bolt', { legalities: { paupercommander: 'not_legal' } })];
      expect(ruleLegality.validate(groups, 'paupercommander', bannedOnly)).toHaveLength(1);
    });
  });
});
