import type { DeckCard } from './deck.types';

const PERMANENT_TYPES = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'];

class CardUtils {
  isLand(card: DeckCard): boolean {
    return this.types(card).includes('Land');
  }

  isPermanent(card: DeckCard): boolean {
    return this.types(card).some((type) => PERMANENT_TYPES.includes(type));
  }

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
