import type { DeckCard } from './deck.types';

const PERMANENT_TYPES = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'];
// CR 702.73a: changeling works in every zone
const CHANGELING = /^Changeling\b/m;
const COMPANION_LINE = /^Companion — /m;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

export type CardMatch = (card: DeckCard) => boolean;

class CardUtils {
  count(cards: DeckCard[]): number {
    return cards.reduce((sum, card) => sum + card.amount, 0);
  }

  isCompanion(card: DeckCard): boolean {
    return COMPANION_LINE.test(card.oracleText ?? '');
  }

  isBasic(card: DeckCard): boolean {
    return this.types(card).includes('Basic');
  }

  hasCreatureType(card: DeckCard, type: string): boolean {
    return this.subtypes(card).includes(type) || this.isEveryCreatureType(card);
  }

  // Mistform Ultimus says it in plain text, Auras / Equipment / tokens with the same words give it to others
  private isEveryCreatureType(card: DeckCard): boolean {
    const name = card.name.replace(REGEX_SPECIAL, '\\$&');
    const selfReference = new RegExp(`^${name} is every creature type`, 'm');
    const oracleText = card.oracleText ?? '';
    return CHANGELING.test(oracleText) || selfReference.test(oracleText);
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
