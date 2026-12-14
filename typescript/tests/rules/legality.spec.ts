import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../../src/deck.types';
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

  describe('commander fallback', () => {
    const commanderFallback = new Set(['leader']);
    const validate = (legalities: DeckCard['legalities'], name = 'leader') =>
      ruleLegality.validate([group(name, { legalities })], 'paupercommander', commanderFallback);

    it.each([
      ['an uncommon creature', 'legal'],
      ['a sticker card Vintage bans (Park Bleater)', 'banned'],
    ] as const)('skips %s Commander allows', (_, vintage) => {
      expect(validate({ paupercommander: 'not_legal', commander: 'legal', vintage })).toEqual([]);
    });

    it('flags a card banned in the format, Commander allowing it', () => {
      expect(validate({ paupercommander: 'banned', commander: 'legal' })).toEqual([
        expect.objectContaining({ message: 'Banned: leader' }),
      ]);
    });

    it.each([
      ['an ante card (Tempest Efreet)', 'banned', 'Banned: leader'],
      ['an acorn card (Angelic Harold)', 'not_legal', 'Not legal: leader'],
    ] as const)('flags %s, Commander decides', (_, commander, message) => {
      expect(validate({ paupercommander: 'not_legal', commander, vintage: 'legal' })).toEqual([
        expect.objectContaining({ message }),
      ]);
    });

    it('treats a missing Commander legality as not legal', () => {
      expect(validate({ paupercommander: 'not_legal' })).toEqual([
        expect.objectContaining({ message: 'Not legal: leader' }),
      ]);
    });

    it('still flags other not legal cards', () => {
      const legalities = { paupercommander: 'not_legal', commander: 'legal' } as const;
      expect(validate(legalities, 'bolt')).toHaveLength(1);
    });
  });
});
