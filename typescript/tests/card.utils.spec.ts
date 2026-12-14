import { describe, expect, it } from 'bun:test';
import { cardUtils } from '../src/card.utils';
import { card } from './deck.fixtures';

describe('cardUtils', () => {
  const wizard = card('wizard', { typeLine: 'Legendary Creature — Human Wizard' });

  it('splits super- and card types', () => {
    expect(cardUtils.types(wizard)).toEqual(['Legendary', 'Creature']);
  });

  it('splits subtypes', () => {
    expect(cardUtils.subtypes(wizard)).toEqual(['Human', 'Wizard']);
  });

  it('has no subtypes without a dash', () => {
    expect(cardUtils.subtypes(card('rock', { typeLine: 'Artifact' }))).toEqual([]);
  });

  describe('a split card has the types of both halves (CR 709.4c)', () => {
    it('joins the card types', () => {
      const split = card('Commit // Memory', { typeLine: 'Instant // Sorcery' });
      expect(cardUtils.types(split)).toEqual(['Instant', 'Sorcery']);
    });

    it('joins the subtypes once', () => {
      const room = card('room', { typeLine: 'Enchantment — Room // Enchantment — Room' });
      expect(cardUtils.subtypes(room)).toEqual(['Room']);
    });
  });

  describe('isPermanent', () => {
    it.each([
      'Artifact',
      'Battle — Siege',
      'Legendary Creature — Elf',
      'Enchantment — Aura',
      'Land',
      'Legendary Planeswalker — Jace',
    ])('is true for %s', (typeLine) => {
      expect(cardUtils.isPermanent(card('permanent', { typeLine }))).toBe(true);
    });

    it.each(['Instant', 'Sorcery', 'Kindred Instant — Elf'])('is false for %s', (typeLine) => {
      expect(cardUtils.isPermanent(card('spell', { typeLine }))).toBe(false);
    });
  });

  describe('hasCreatureType', () => {
    const typeLine = 'Creature — Shapeshifter';

    it('is not every creature type when the text only names a changeling card', () => {
      const oracleText = 'Search your library for a card named Changeling Outcast.';
      expect(cardUtils.hasCreatureType(card('tutor', { typeLine, oracleText }), 'Cat')).toBe(false);
    });

    it('finds the self reference on a later line', () => {
      const oracleText = 'Flying\nTest Morph is every creature type.';
      expect(cardUtils.hasCreatureType(card('Test Morph', { typeLine, oracleText }), 'Cat')).toBe(
        true,
      );
    });

    it('matches a name with regex characters literally', () => {
      const name = 'B.F.M. (Big Furry Monster)';
      const oracleText = `${name} is every creature type.`;
      expect(cardUtils.hasCreatureType(card(name, { typeLine, oracleText }), 'Cat')).toBe(true);
    });
  });
});
