import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

const MAX_COMMANDERS = 2;

type Pairing = (first: DeckCard, second: DeckCard) => boolean;

// "Partner (...)" or "Partner—Friends forever (...)", not "Partner with <name>"
const PARTNER_LINE = /^Partner(?:—([^(\n]+?))?(?: \(|$)/m;

const partner: Pairing = (first, second) => {
  const group = partnerGroup(first);
  return group !== null && group === partnerGroup(second);
};

// "Partner with Toothy, Imaginary Friend (When this creature enters, ...)"
const PARTNER_WITH_LINE = /^Partner with ([^(\n]+?)(?: \(|$)/m;

const partnerWith: Pairing = (first, second) =>
  first.oracleText?.match(PARTNER_WITH_LINE)?.[1] === second.name &&
  second.oracleText?.match(PARTNER_WITH_LINE)?.[1] === first.name;

const CHOOSE_A_BACKGROUND_LINE = /^Choose a Background(?: \(|$)/m;

const background: Pairing = (first, second) =>
  CHOOSE_A_BACKGROUND_LINE.test(first.oracleText ?? '') && isBackground(second);

const DOCTORS_COMPANION_LINE = /^Doctor's companion(?: \(|$)/m;

// 702.124m: the Doctor has to be a legendary Time Lord Doctor without other creature types
const doctorsCompanion: Pairing = (first, second) =>
  DOCTORS_COMPANION_LINE.test(first.oracleText ?? '') &&
  /^Legendary Creature — Time Lord Doctor$/.test(frontFace(second));

const PAIRINGS: readonly Pairing[] = [partner, partnerWith, background, doctorsCompanion];

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  if (!limits.commander) return [];

  const commanders = deck.commander.flatMap((card) => Array<DeckCard>(card.amount).fill(card));
  if (commanders.length === 0) {
    return [new DeckValidationIssue('commander', 'warning', 'No commander')];
  }

  return [...invalidCommanders(deck.commander), ...pairing(commanders)];
}

function invalidCommanders(cards: DeckCard[]): DeckValidationIssue[] {
  return cards
    .filter((card) => !canLead(card) && !isChosenBackground(card, cards))
    .map((card) => issue(`Not a valid commander: ${card.name}`, [card.id]));
}

function pairing(commanders: DeckCard[]): DeckValidationIssue[] {
  const ids = [...new Set(commanders.map((card) => card.id))];
  if (commanders.length > MAX_COMMANDERS) {
    return [issue(`${commanders.length} commanders, allows at most ${MAX_COMMANDERS}`, ids)];
  }
  if (commanders.length < 2) return [];

  const [first, second] = commanders;
  if (PAIRINGS.some((paired) => paired(first, second) || paired(second, first))) return [];
  return [issue(`${first.name} and ${second.name} can't be commanders together`, ids)];
}

// 903.3: a legendary creature, Vehicle, or Spacecraft with a power / toughness box
function canLead(card: DeckCard): boolean {
  if (card.oracleText?.includes('can be your commander')) return true;

  const { types, subtypes } = frontFaceTypes(card);
  if (!types.includes('Legendary')) return false;
  if (types.includes('Creature') || subtypes.includes('Vehicle')) return true;
  return subtypes.includes('Spacecraft') && card.power !== null;
}

function isChosenBackground(card: DeckCard, commanders: DeckCard[]): boolean {
  return commanders.some((other) => other !== card && background(other, card));
}

function isBackground(card: DeckCard): boolean {
  const { types, subtypes } = frontFaceTypes(card);
  return (
    types.includes('Legendary') && types.includes('Enchantment') && subtypes.includes('Background')
  );
}

function frontFaceTypes(card: DeckCard): { types: string[]; subtypes: string[] } {
  const [types, subtypes = ''] = frontFace(card).split(' — ');
  return { types: types.split(' '), subtypes: subtypes.split(' ') };
}

function frontFace(card: DeckCard): string {
  return card.typeLine.split(' // ')[0];
}

function partnerGroup(card: DeckCard): string | null {
  const match = card.oracleText?.match(PARTNER_LINE);
  if (!match) return null;
  return match[1] ?? '';
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('commander', 'error', message, deckCardIds);
}
