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

const PAIRINGS: readonly Pairing[] = [partner, partnerWith];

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
    .filter((card) => !canLead(card))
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

function canLead(card: DeckCard): boolean {
  const frontFace = card.typeLine.split(' // ')[0];
  if (frontFace.includes('Legendary') && frontFace.includes('Creature')) return true;
  return card.oracleText?.includes('can be your commander') ?? false;
}

function partnerGroup(card: DeckCard): string | null {
  const match = card.oracleText?.match(PARTNER_LINE);
  if (!match) return null;
  return match[1] ?? '';
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('commander', 'error', message, deckCardIds);
}
