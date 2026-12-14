import type { DeckCard } from './deck.types';

class CardUtils {
  frontFace(card: DeckCard): string {
    return card.typeLine.split(' // ')[0];
  }

  types(card: DeckCard): string[] {
    return this.typeParts(card)[0].split(' ');
  }

  subtypes(card: DeckCard): string[] {
    const subtypes = this.typeParts(card)[1];
    return subtypes ? subtypes.split(' ') : [];
  }

  private typeParts(card: DeckCard): string[] {
    return this.frontFace(card).split(' — ');
  }
}

export const cardUtils = new CardUtils();
