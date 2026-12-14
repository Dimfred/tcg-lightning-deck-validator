import { cardUtils } from './card.utils';
import type { DeckCard } from './deck.types';

type CardMatch = (card: DeckCard) => boolean;

export interface CompanionCondition {
  breakingCards?: (startingDeck: DeckCard[]) => DeckCard[];
  extraCards?: number;
}

const NONLAND_CARD_TYPES = [
  'Artifact',
  'Battle',
  'Creature',
  'Enchantment',
  'Instant',
  'Kindred',
  'Planeswalker',
  'Sorcery',
];
const KAHEERA_TYPES = ['Cat', 'Elemental', 'Nightmare', 'Dinosaur', 'Beast'];
const EVERY_CREATURE_TYPE = /^Changeling\b|is every creature type/m;
// one mana symbol: {R}, {2}, {X}, {R/G}, {2/W}, {G/P}
const MANA_SYMBOL = /\{[^}]+\}/g;

const each =
  (match: CardMatch) =>
  (startingDeck: DeckCard[]): DeckCard[] =>
    startingDeck.filter((card) => !match(card));

const isKaheeraCreature: CardMatch = (card) =>
  !cardUtils.types(card).includes('Creature') ||
  EVERY_CREATURE_TYPE.test(card.oracleText ?? '') ||
  cardUtils.subtypes(card).some((subtype) => KAHEERA_TYPES.includes(subtype));

// CR 709.4b: a split card's mana cost shows the symbols of both halves, Fire // Ice has {1} twice
const hasUniqueManaSymbols: CardMatch = (card) => {
  const symbols = card.manaCost?.match(MANA_SYMBOL) ?? [];
  return new Set(symbols).size === symbols.length;
};

function withoutSharedCardType(startingDeck: DeckCard[]): DeckCard[] {
  const nonland = startingDeck.filter((card) => !cardUtils.isLand(card));
  const count = (type: string) =>
    nonland
      .filter((card) => cardUtils.types(card).includes(type))
      .reduce((sum, card) => sum + card.amount, 0);
  const shared = NONLAND_CARD_TYPES.reduce((best, type) =>
    count(type) > count(best) ? type : best,
  );
  return nonland.filter((card) => !cardUtils.types(card).includes(shared));
}

function withDuplicateNames(startingDeck: DeckCard[]): DeckCard[] {
  const nonland = startingDeck.filter((card) => !cardUtils.isLand(card));
  const copies = new Map<string, number>();
  for (const card of nonland) {
    copies.set(card.oracleId, (copies.get(card.oracleId) ?? 0) + card.amount);
  }
  return nonland.filter((card) => (copies.get(card.oracleId) ?? 0) > 1);
}

// CR 702.139: "Companion — <condition>", keyed by companion name
export const COMPANIONS: Readonly<Record<string, CompanionCondition>> = {
  'Gyruda, Doom of Depths': { breakingCards: each((card) => card.manaValue % 2 === 0) },
  'Jegantha, the Wellspring': { breakingCards: each(hasUniqueManaSymbols) },
  'Kaheera, the Orphanguard': { breakingCards: each(isKaheeraCreature) },
  'Keruga, the Macrosage': {
    breakingCards: each((card) => cardUtils.isLand(card) || card.manaValue >= 3),
  },
  'Lurrus of the Dream-Den': {
    breakingCards: each((card) => !cardUtils.isPermanent(card) || card.manaValue <= 2),
  },
  'Lutri, the Spellchaser': { breakingCards: withDuplicateNames },
  'Obosh, the Preypiercer': {
    breakingCards: each((card) => cardUtils.isLand(card) || card.manaValue % 2 === 1),
  },
  'Umori, the Collector': { breakingCards: withoutSharedCardType },
  'Yorion, Sky Nomad': { extraCards: 20 },
};
