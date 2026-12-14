import { COMPANIONS } from '../companions';
import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

// CR 103.2b
const MAX_COMPANIONS = 1;
const COMPANION_LINE = /^Companion — /m;

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  return [
    ...invalidCompanions(deck.companion, limits),
    ...tooMany(deck.companion),
    ...deck.companion.flatMap((card) => brokenCondition(card, deck, limits)),
  ];
}

// CR 702.139b: the starting deck is the deck without the sideboard, in Commander with the commander
function brokenCondition(
  companion: DeckCard,
  deck: Deck,
  limits: FormatLimits,
): DeckValidationIssue[] {
  const condition = COMPANIONS[companion.name];
  if (!condition) return [];

  const startingDeck = [...deck.commander, ...deck.mainboard];
  const breakers = condition.breakingCards?.(startingDeck) ?? [];
  const issues = breakers.length ? [breakingCardsIssue(companion, breakers)] : [];
  if (condition.extraCards === undefined) return issues;

  const size = startingDeck.reduce((sum, card) => sum + card.amount, 0);
  const minSize = limits.mainboard.min + condition.extraCards;
  if (size >= minSize) return issues;
  const message = `${companion.name} needs at least ${minSize} cards, the deck has ${size}`;
  return [...issues, issue(message, [companion.id])];
}

function breakingCardsIssue(companion: DeckCard, breakers: DeckCard[]): DeckValidationIssue {
  const count = breakers.reduce((sum, card) => sum + card.amount, 0);
  const cards = count === 1 ? '1 card breaks' : `${count} cards break`;
  const ids = [companion.id, ...breakers.map((card) => card.id)];
  return issue(`${cards} the companion condition of ${companion.name}`, ids);
}

function invalidCompanions(cards: DeckCard[], limits: FormatLimits): DeckValidationIssue[] {
  return cards.flatMap((card) => {
    if (!COMPANION_LINE.test(card.oracleText ?? '')) {
      return [issue(`Not a companion: ${card.name}`, [card.id])];
    }
    if (limits.bannedAsCompanion?.includes(card.name)) {
      return [issue(`Banned as companion: ${card.name}`, [card.id])];
    }
    return [];
  });
}

function tooMany(cards: DeckCard[]): DeckValidationIssue[] {
  const count = cards.reduce((sum, card) => sum + card.amount, 0);
  if (count <= MAX_COMPANIONS) return [];

  const ids = cards.map((card) => card.id);
  return [issue(`${count} companions, allows at most ${MAX_COMPANIONS}`, ids)];
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('companion', 'error', message, deckCardIds);
}
