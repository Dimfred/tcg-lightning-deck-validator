import type { DeckCard } from './deck.types';

const PERMANENT_TYPES = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'];
// CR 702.73a: changeling works in every zone, Mistform Ultimus says it in plain text
const EVERY_CREATURE_TYPE = /^Changeling\b|is every creature type/m;

class CardUtils {
  hasCreatureType(card: DeckCard, type: string): boolean {
    return this.subtypes(card).includes(type) || EVERY_CREATURE_TYPE.test(card.oracleText ?? '');
  }

  isLand(card: DeckCard): boolean {
    return this.types(card).includes('Land');
  }

  isPermanent(card: DeckCard): boolean {
    return this.types(card).some((type) => PERMANENT_TYPES.includes(type));
  }

  types(card: DeckCard): string[] {
    return this.fromHalves(card, (half) => half.split(' — ')[0]);
  }

  subtypes(card: DeckCard): string[] {
    return this.fromHalves(card, (half) => half.split(' — ')[1] ?? '');
  }

  // only split cards pass a "X // Y" type line, CR 709.4c gives them the types of both halves
  private fromHalves(card: DeckCard, part: (half: string) => string): string[] {
    const words = card.typeLine.split(' // ').flatMap((half) => part(half).split(' '));
    return [...new Set(words.filter(Boolean))];
  }
}

export const cardUtils = new CardUtils();
