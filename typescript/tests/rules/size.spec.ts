import { describe, expect, it } from 'bun:test';
import type { FormatLimits } from '../../src/formats';
import * as ruleSize from '../../src/rules/size';
import { card, deck } from '../deck.fixtures';

const limits: FormatLimits = { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 };

describe('rules/size mainboard', () => {
  it('warns below the minimum', () => {
    expect(ruleSize.validate(deck([card('bolt', { amount: 59 })]), limits)).toEqual([
      expect.objectContaining({
        ruleId: 'mainboard-size',
        severity: 'warning',
        message: '59 / 60 cards, needs at least 60',
        deckCardIds: [],
      }),
    ]);
  });

  it.each([60, 250])('passes %i cards without a maximum', (amount) => {
    expect(ruleSize.validate(deck([card('bolt', { amount })]), limits)).toEqual([]);
  });

  it('errors above the maximum', () => {
    const capped = { ...limits, mainboard: { min: 60, max: 60 } };
    expect(ruleSize.validate(deck([card('bolt', { amount: 61 })]), capped)).toEqual([
      expect.objectContaining({ ruleId: 'mainboard-size', severity: 'error' }),
    ]);
  });

  it('passes at the maximum', () => {
    const capped = { ...limits, mainboard: { min: 60, max: 60 } };
    expect(ruleSize.validate(deck([card('bolt', { amount: 60 })]), capped)).toEqual([]);
  });

  it('ignores the sideboard', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 58 })], [card('bolt', { amount: 2 })]),
      limits,
    );
    expect(result.map((issue) => issue.ruleId)).toEqual(['mainboard-size']);
  });

  it('counts the commander section toward the deck size', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 59 })], [], [card('leader')]),
      limits,
    );
    expect(result).toEqual([]);
  });

  describe('Whtz, the Bibliophile', () => {
    const capped: FormatLimits = {
      ...limits,
      mainboard: { min: 100, max: 100 },
      commander: 'commander',
    };
    const whtz = [card('Whtz, the Bibliophile')];

    it('lifts the maximum', () => {
      const result = ruleSize.validate(deck([card('bolt', { amount: 199 })], [], whtz), capped);
      expect(result).toEqual([]);
    });

    it('keeps the minimum', () => {
      const result = ruleSize.validate(deck([card('bolt', { amount: 98 })], [], whtz), capped);
      expect(result).toEqual([expect.objectContaining({ severity: 'warning' })]);
    });

    it('keeps the maximum in oathbreaker, where Whtz is no oathbreaker', () => {
      const oathbreaker: FormatLimits = {
        ...limits,
        mainboard: { min: 60, max: 60 },
        commander: 'oathbreaker',
      };
      const result = ruleSize.validate(deck([card('bolt', { amount: 82 })], [], whtz), oathbreaker);
      expect(result).toEqual([
        expect.objectContaining({ message: '83 / 60 cards, allows at most 60' }),
      ]);
    });
  });
});

describe('rules/size sideboard', () => {
  it('passes at the maximum, mainboard not counted', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 60 })], [card('bolt', { amount: 15 })]),
      limits,
    );
    expect(result).toEqual([]);
  });

  it('errors above the maximum', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 60 })], [card('bolt', { amount: 16 })]),
      limits,
    );
    expect(result).toEqual([
      expect.objectContaining({ ruleId: 'sideboard-size', severity: 'error' }),
    ]);
  });

  it('errors on any sideboard card when the format allows none', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 60 })], [card('bolt', { amount: 2 })]),
      { ...limits, sideboard: { max: 0 } },
    );
    expect(result).toEqual([
      expect.objectContaining({
        ruleId: 'sideboard-size',
        severity: 'error',
        message: '2 sideboard cards, the format has no sideboard',
      }),
    ]);
  });

  it('counts the companion as a sideboard card', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 60 })], [card('bolt', { amount: 15 })], [], [card('lurrus')]),
      limits,
    );
    expect(result).toEqual([
      expect.objectContaining({ message: '16 / 15 sideboard cards, allows at most 15' }),
    ]);
  });

  it.each(['commander', 'paupercommander', 'brawl'] as const)(
    'keeps the companion outside the game in %s',
    (commander) => {
      const commanderLimits: FormatLimits = { ...limits, sideboard: { max: 0 }, commander };
      const result = ruleSize.validate(
        deck([card('bolt', { amount: 60 })], [], [], [card('lurrus')]),
        commanderLimits,
      );
      expect(result).toEqual([]);
    },
  );

  it('counts the companion as a sideboard card in oathbreaker, which has none', () => {
    const oathbreakerLimits: FormatLimits = {
      ...limits,
      sideboard: { max: 0 },
      commander: 'oathbreaker',
    };
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 60 })], [], [], [card('lurrus')]),
      oathbreakerLimits,
    );
    expect(result).toEqual([
      expect.objectContaining({
        message: '1 sideboard card, the format has no sideboard',
        deckCardIds: ['lurrus'],
      }),
    ]);
  });

  it('skips formats without a sideboard limit', () => {
    const result = ruleSize.validate(
      deck([card('bolt', { amount: 60 })], [card('bolt', { amount: 99 })]),
      { mainboard: { min: 60 }, copies: 4 },
    );
    expect(result).toEqual([]);
  });
});
