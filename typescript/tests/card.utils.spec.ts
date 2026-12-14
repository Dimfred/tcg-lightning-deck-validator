import { describe, expect, it } from 'bun:test';
import { cardUtils } from '../src/card.utils';
import { card } from './deck.fixtures';

describe('cardUtils', () => {
  const dfc = card('dfc', {
    typeLine: 'Legendary Creature — Human Wizard // Legendary Planeswalker — Jace',
  });

  it('takes the front face of a double faced card', () => {
    expect(cardUtils.frontFace(dfc)).toBe('Legendary Creature — Human Wizard');
  });

  it('splits super- and card types of the front face', () => {
    expect(cardUtils.types(dfc)).toEqual(['Legendary', 'Creature']);
  });

  it('splits subtypes of the front face', () => {
    expect(cardUtils.subtypes(dfc)).toEqual(['Human', 'Wizard']);
  });

  it('has no subtypes without a dash', () => {
    expect(cardUtils.subtypes(card('rock', { typeLine: 'Artifact' }))).toEqual([]);
  });
});
