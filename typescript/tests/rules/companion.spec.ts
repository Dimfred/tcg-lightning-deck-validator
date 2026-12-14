import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../../src/deck.types';
import type { FormatLimits } from '../../src/formats';
import * as ruleCompanion from '../../src/rules/companion';
import { card, deck } from '../deck.fixtures';

const pauper: FormatLimits = { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 };

const companion = (name: string, overrides: Partial<DeckCard> = {}) =>
  card(name, {
    oracleText:
      'Companion — Each permanent card in your starting deck has mana value 2 or less. (If this card is your chosen companion, you may put it into your hand from outside the game for {3} as a sorcery.)\nLifelink',
    ...overrides,
  });
const validate = (companions: DeckCard[]) =>
  ruleCompanion.validate(deck([], [], [], companions), pauper);

describe('rules/companion', () => {
  it('passes without a companion', () => {
    expect(validate([])).toEqual([]);
  });

  it('passes one card with companion', () => {
    expect(validate([companion('lurrus')])).toEqual([]);
  });

  it('errors on a card that names companion only mid-line', () => {
    const fake = card('fake', { oracleText: 'Your Companion — whatever it is — costs {1} less.' });
    expect(validate([fake])).toEqual([
      expect.objectContaining({ message: 'Not a companion: fake' }),
    ]);
  });

  it('errors on a card without companion', () => {
    expect(validate([card('bolt')])).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        severity: 'error',
        message: 'Not a companion: bolt',
        deckCardIds: ['bolt'],
      }),
    ]);
  });

  it('errors on a companion banned as companion in the format', () => {
    const limits: FormatLimits = {
      mainboard: { min: 100 },
      copies: 1,
      bannedAsCompanion: ['Lutri, the Spellchaser'],
    };
    const lutri = companion('Lutri, the Spellchaser');
    expect(ruleCompanion.validate(deck([], [], [], [lutri]), limits)).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        message: 'Banned as companion: Lutri, the Spellchaser',
        deckCardIds: ['Lutri, the Spellchaser'],
      }),
    ]);
  });

  describe('deckbuilding condition', () => {
    const lurrus = companion('Lurrus of the Dream-Den');
    const rhino = card('rhino', { manaValue: 3 });

    it('errors with the companion and the cards that break it', () => {
      const mainboard = [card('bear', { manaValue: 2 }), rhino];
      expect(ruleCompanion.validate(deck(mainboard, [], [], [lurrus]), pauper)).toEqual([
        expect.objectContaining({
          ruleId: 'companion',
          severity: 'error',
          message: '1 card breaks the companion condition of Lurrus of the Dream-Den',
          deckCardIds: ['Lurrus of the Dream-Den', 'rhino'],
        }),
      ]);
    });

    it('checks the commander as part of the starting deck (CR 702.139b)', () => {
      const issues = ruleCompanion.validate(deck([], [], [rhino], [lurrus]), pauper);
      expect(issues.flatMap((issue) => issue.deckCardIds)).toEqual([
        'Lurrus of the Dream-Den',
        'rhino',
      ]);
    });

    it('ignores the sideboard', () => {
      expect(ruleCompanion.validate(deck([], [rhino], [], [lurrus]), pauper)).toEqual([]);
    });

    it('skips companions without a checked condition', () => {
      const zirda = companion('Zirda, the Dawnwaker');
      expect(ruleCompanion.validate(deck([rhino], [], [], [zirda]), pauper)).toEqual([]);
    });

    it('errors when Yorion has less than 20 cards above the minimum', () => {
      const yorion = companion('Yorion, Sky Nomad');
      const mainboard = [card('bear', { amount: 78 })];
      expect(
        ruleCompanion.validate(deck(mainboard, [], [card('leader')], [yorion]), pauper),
      ).toEqual([
        expect.objectContaining({
          ruleId: 'companion',
          message: 'Yorion, Sky Nomad needs at least 80 cards, the deck has 79',
          deckCardIds: ['Yorion, Sky Nomad'],
        }),
      ]);
    });

    it('passes Yorion with 20 cards above the minimum', () => {
      const yorion = companion('Yorion, Sky Nomad');
      const mainboard = [card('bear', { amount: 80 })];
      expect(ruleCompanion.validate(deck(mainboard, [], [], [yorion]), pauper)).toEqual([]);
    });
  });

  it('errors on two companions', () => {
    expect(validate([companion('lurrus'), companion('jegantha')])).toEqual([
      expect.objectContaining({ message: '2 companions, allows at most 1' }),
    ]);
  });

  it('errors on more than one companion, counting the amount of a row', () => {
    expect(validate([companion('lurrus'), companion('jegantha', { amount: 2 })])).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        severity: 'error',
        message: '3 companions, allows at most 1',
        deckCardIds: ['lurrus', 'jegantha'],
      }),
    ]);
  });
});
