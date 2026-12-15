import type { Deck, DeckCard, DeckCardGroup } from '../src/deck.types';

export const card = (name: string, overrides: Partial<DeckCard> = {}): DeckCard => ({
  id: name,
  oracleId: name,
  name,
  amount: 1,
  typeLine: 'Creature — Test',
  manaValue: 0,
  manaCost: null,
  oracleText: null,
  power: null,
  colorIdentity: [],
  legalities: {},
  ...overrides,
});

export const deck = (
  mainboard: DeckCard[],
  sideboard: DeckCard[] = [],
  commander: DeckCard[] = [],
  companion: DeckCard[] = [],
): Deck => ({
  commander,
  mainboard,
  sideboard,
  companion,
});

export const group = (name: string, overrides: Partial<DeckCard> = {}): DeckCardGroup => {
  const groupCard = card(name, overrides);
  return {
    name,
    card: groupCard,
    cards: [groupCard],
    amount: groupCard.amount,
    deckCardIds: [groupCard.id],
  };
};
