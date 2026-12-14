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
  const variant = limits.commander;
  if (variant !== 'commander' && variant !== 'paupercommander' && variant !== 'brawl') return [];
  const pauper = variant === 'paupercommander';
  if (pauper) assertPrintedRarities(deck.commander);

  const commanders = deck.commander.flatMap((card) => Array<DeckCard>(card.amount).fill(card));
  if (commanders.length === 0) {
    return [new DeckValidationIssue('commander', 'warning', 'No commander')];
  }

  const pairings = pauper ? PAUPER_PAIRINGS : PAIRINGS;
  return [...invalidCommanders(deck.commander, variant), ...pairing(commanders, pairings)];
}

type CommanderVariant = 'commander' | 'paupercommander' | 'brawl';

// the caller forgot to load the printings, validating without them would reject every commander
function assertPrintedRarities(cards: DeckCard[]): void {
  const missing = cards.find((card) => card.printedRarities === undefined);
  if (missing) throw new Error(`Pauper Commander needs printedRarities on ${missing.name}`);
}

function invalidCommanders(cards: DeckCard[], variant: CommanderVariant): DeckValidationIssue[] {
  return cards.flatMap((card) => {
    if (!canLead(card, variant) && !isChosenBackground(card, cards)) {
      return [issue(`Not a valid commander: ${card.name}`, [card.id])];
    }
    if (variant === 'paupercommander' && !card.printedRarities?.includes('uncommon')) {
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
// PDH (pdhhomebase.com/rules) drops legendary and asks for a nonland card,
// Brawl (magic.wizards.com/en/formats/brawl) adds planeswalkers
function canLead(card: DeckCard, variant: CommanderVariant): boolean {
  if (card.oracleText?.includes('can be your commander')) return true;
  const types = cardUtils.types(card);
  if (variant === 'paupercommander') return !types.includes('Land') && isCreatureLike(card);

  if (!types.includes('Legendary')) return false;
  if (variant === 'brawl' && types.includes('Planeswalker')) return true;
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
