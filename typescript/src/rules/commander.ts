import { cardUtils } from '../card.utils';
import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';
import {
  background,
  doctorsCompanion,
  type Pairing,
  pairs,
  partner,
  partnerWith,
} from '../pairings';

const MAX_COMMANDERS = 2;
// CR 903.3 asks for a creature card, Grist: "As long as Grist isn't on the battlefield, it's a 1/1 Insect creature"
const CREATURE_OUTSIDE_BATTLEFIELD = /isn't on the battlefield, it's an? [^.]*creature/;

const PAIRINGS: readonly Pairing[] = [partner, partnerWith, background, doctorsCompanion];
// PDH comprehensive rules 907 know no Doctor's companion
const PAUPER_PAIRINGS: readonly Pairing[] = [partner, partnerWith, background];

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  if (limits.commander !== 'commander' && limits.commander !== 'paupercommander') return [];
  const pauper = limits.commander === 'paupercommander';
  if (pauper) assertPrintedRarities(deck.commander);

  const commanders = deck.commander.flatMap((card) => Array<DeckCard>(card.amount).fill(card));
  if (commanders.length === 0) {
    return [new DeckValidationIssue('commander', 'warning', 'No commander')];
  }

  const pairings = pauper ? PAUPER_PAIRINGS : PAIRINGS;
  return [...invalidCommanders(deck.commander, pauper), ...pairing(commanders, pairings)];
}

// the caller forgot to load the printings, validating without them would reject every commander
function assertPrintedRarities(cards: DeckCard[]): void {
  const missing = cards.find((card) => card.printedRarities === undefined);
  if (missing) throw new Error(`Pauper Commander needs printedRarities on ${missing.name}`);
}

function invalidCommanders(cards: DeckCard[], pauper: boolean): DeckValidationIssue[] {
  return cards.flatMap((card) => {
    if (!canLead(card, pauper) && !isChosenBackground(card, cards)) {
      return [issue(`Not a valid commander: ${card.name}`, [card.id])];
    }
    if (pauper && !card.printedRarities?.includes('uncommon')) {
      return [issue(`Not printed at uncommon: ${card.name}`, [card.id])];
    }
    return [];
  });
}

function pairing(commanders: DeckCard[], pairings: readonly Pairing[]): DeckValidationIssue[] {
  const ids = [...new Set(commanders.map((card) => card.id))];
  if (commanders.length > MAX_COMMANDERS) {
    return [issue(`${commanders.length} commanders, allows at most ${MAX_COMMANDERS}`, ids)];
  }
  if (commanders.length < 2) return [];

  const [first, second] = commanders;
  if (pairs(pairings, first, second)) return [];
  return [issue(`${first.name} and ${second.name} can't be commanders together`, ids)];
}

// 903.3: a legendary creature, Vehicle, or Spacecraft with a power / toughness box,
// PDH (pdhhomebase.com/rules) drops legendary and asks for a nonland card
function canLead(card: DeckCard, pauper: boolean): boolean {
  const types = cardUtils.types(card);
  if (pauper) return !types.includes('Land') && isCreatureLike(card);
  if (card.oracleText?.includes('can be your commander')) return true;

  if (!types.includes('Legendary')) return false;
  return isCreatureLike(card) || CREATURE_OUTSIDE_BATTLEFIELD.test(card.oracleText ?? '');
}

function isCreatureLike(card: DeckCard): boolean {
  const subtypes = cardUtils.subtypes(card);
  if (cardUtils.types(card).includes('Creature') || subtypes.includes('Vehicle')) return true;
  return subtypes.includes('Spacecraft') && card.power !== null;
}

function isChosenBackground(card: DeckCard, commanders: DeckCard[]): boolean {
  return commanders.some((other) => other !== card && background(other, card));
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('commander', 'error', message, deckCardIds);
}
