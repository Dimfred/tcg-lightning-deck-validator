import { cardUtils } from './card.utils';
import type { DeckCard } from './deck.types';

type CardMatch = (card: DeckCard) => boolean;

export interface Rulebreaker {
  anyColorIdentity?: CardMatch;
  oneExtraColor?: CardMatch;
  noMaxDeckSize?: boolean;
}

const isBasicLand: CardMatch = (card) => cardUtils.types(card).includes('Basic');
const hasType =
  (type: string): CardMatch =>
  (card) =>
    cardUtils.types(card).includes(type);
const hasSubtype =
  (subtype: string): CardMatch =>
  (card) =>
    cardUtils.subtypes(card).includes(subtype);
const hasCreatureType =
  (type: string): CardMatch =>
  (card) =>
    cardUtils.hasCreatureType(card, type);
const anyOf =
  (...matches: CardMatch[]): CardMatch =>
  (card) =>
    matches.some((match) => match(card));

// CR 903.5e: "Rulebreaker — A deck with this commander can have ...", keyed by commander name
export const RULEBREAKERS: Readonly<Record<string, Rulebreaker>> = {
  'Grizzlegom, Hurloon Hero': { anyColorIdentity: hasType('Land') },
  'Maular, the Next Evolution': {
    anyColorIdentity: anyOf(
      isBasicLand,
      (card) => hasType('Creature')(card) && card.manaValue >= 7,
    ),
  },
  'Seluma, Light of Aysen': { anyColorIdentity: anyOf(isBasicLand, hasCreatureType('Angel')) },
  'The Everforger': {
    anyColorIdentity: anyOf(
      isBasicLand,
      (card) => hasType('Artifact')(card) && hasType('Creature')(card),
      hasSubtype('Equipment'),
    ),
  },
  'The Unluckiest Planeswalker': { anyColorIdentity: anyOf(isBasicLand, hasSubtype('Aura')) },
  'Tolabow, Loch Rascal': {
    anyColorIdentity: isBasicLand,
    oneExtraColor: anyOf(hasType('Instant'), hasType('Sorcery')),
  },
  'Valko Indorian': { anyColorIdentity: anyOf(isBasicLand, hasCreatureType('Phyrexian')) },
  'Whtz, the Bibliophile': { noMaxDeckSize: true },
};
