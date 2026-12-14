import { cardUtils } from './card.utils';
import type { DeckCard } from './deck.types';

export type Pairing = (first: DeckCard, second: DeckCard) => boolean;

// "Partner (...)" or "Partner—Friends forever (...)", not "Partner with <name>"
const PARTNER_LINE = /^Partner(?:—([^(\n]+?))?(?: \(|$)/m;

export const partner: Pairing = (first, second) => {
  const group = partnerGroup(first);
  return group !== null && group === partnerGroup(second);
};

// "Partner with Toothy, Imaginary Friend (When this creature enters, ...)"
const PARTNER_WITH_LINE = /^Partner with ([^(\n]+?)(?: \(|$)/m;

export const partnerWith: Pairing = (first, second) =>
  first.oracleText?.match(PARTNER_WITH_LINE)?.[1] === second.name &&
  second.oracleText?.match(PARTNER_WITH_LINE)?.[1] === first.name;

const CHOOSE_A_BACKGROUND_LINE = /^Choose a Background(?: \(|$)/m;

export const background: Pairing = (first, second) =>
  CHOOSE_A_BACKGROUND_LINE.test(first.oracleText ?? '') &&
  cardUtils.subtypes(second).includes('Background');

const DOCTORS_COMPANION_LINE = /^Doctor's companion(?: \(|$)/m;

// 702.124m: the Doctor has to be a legendary Time Lord Doctor without other creature types
export const doctorsCompanion: Pairing = (first, second) =>
  DOCTORS_COMPANION_LINE.test(first.oracleText ?? '') &&
  /^Legendary Creature — Time Lord Doctor$/.test(second.typeLine);

export function pairs(pairings: readonly Pairing[], first: DeckCard, second: DeckCard): boolean {
  return pairings.some((paired) => paired(first, second) || paired(second, first));
}

function partnerGroup(card: DeckCard): string | null {
  const match = card.oracleText?.match(PARTNER_LINE);
  if (!match) return null;
  return match[1] ?? '';
}
