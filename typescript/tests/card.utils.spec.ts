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
});
