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

  describe('vintage fallback', () => {
    const vintageFallback = new Set(['leader']);

    it('skips a not legal card that Vintage allows', () => {
      const legalities = { paupercommander: 'not_legal', vintage: 'legal' } as const;
      const groups = [group('leader', { legalities })];
      expect(ruleLegality.validate(groups, 'paupercommander', vintageFallback)).toEqual([]);
    });

    it('flags a card banned in the format, Vintage allowing it', () => {
      const legalities = { paupercommander: 'banned', vintage: 'legal' } as const;
      const groups = [group('leader', { legalities })];
      expect(ruleLegality.validate(groups, 'paupercommander', vintageFallback)).toEqual([
        expect.objectContaining({ message: 'Banned: leader' }),
      ]);
    });

    it.each([
      ['an ante card (Tempest Efreet)', 'banned', 'Banned: leader'],
      ['an acorn card (Angelic Harold)', 'not_legal', 'Not legal: leader'],
    ] as const)('flags %s, Vintage decides', (_, vintage, message) => {
      const legalities = { paupercommander: 'not_legal', vintage } as const;
      const groups = [group('leader', { legalities })];
      expect(ruleLegality.validate(groups, 'paupercommander', vintageFallback)).toEqual([
        expect.objectContaining({ message }),
      ]);
    });

    it('still flags other not legal cards', () => {
      const legalities = { paupercommander: 'not_legal', vintage: 'legal' } as const;
      const groups = [group('bolt', { legalities })];
      expect(ruleLegality.validate(groups, 'paupercommander', vintageFallback)).toHaveLength(1);
    });
  });
});
