import type { Deck, DeckCard, DeckCardGroup } from '../src/deck.types';

export const card = (name: string, overrides: Partial<DeckCard> = {}): DeckCard => ({
  id: name,
  name,
  amount: 1,
  typeLine: 'Creature — Test',
  oracleText: null,
  legalities: {},
  ...overrides,
});

export const deck = (mainboard: DeckCard[], sideboard: DeckCard[] = []): Deck => ({
  mainboard,
  sideboard,
});

export const group = (name: string, overrides: Partial<DeckCard> = {}): DeckCardGroup => {
  const groupCard = card(name, overrides);
  return { name, card: groupCard, amount: groupCard.amount, deckCardIds: [groupCard.id] };
};
