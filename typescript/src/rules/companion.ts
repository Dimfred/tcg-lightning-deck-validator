import { cardUtils } from '../card.utils';
import { COMPANIONS } from '../companions';
import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

// CR 103.2b
const MAX_COMPANIONS = 1;

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  return [
    ...invalidCompanions(deck.companion, limits),
    ...tooMany(deck.companion),
    ...deck.companion.flatMap((card) => brokenCondition(card, deck, limits)),
    ...unknownCompanion(deck),
  ];
}

// Rules only takes a single Companion card of the sideboard as the companion
function unknownCompanion(deck: Deck): DeckValidationIssue[] {
  if (deck.companion.length > 0) return [];
  const companions = deck.sideboard.filter((card) => cardUtils.isCompanion(card));
  const count = new Set(companions.map((card) => card.oracleId)).size;
  if (count <= MAX_COMPANIONS) return [];

  const message = `${count} Companion cards in the sideboard, the companion condition is not checked`;
  const ids = companions.map((card) => card.id);
  return [new DeckValidationIssue('companion', 'warning', message, ids)];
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

  const size = cardUtils.count(startingDeck);
  const minSize = limits.mainboard.min + condition.extraCards;
  if (size >= minSize) return issues;
  const message = `${companion.name} needs at least ${minSize} cards, the deck has ${size}`;
  return [...issues, issue(message, [companion.id])];
}

function breakingCardsIssue(companion: DeckCard, breakers: DeckCard[]): DeckValidationIssue {
  const count = cardUtils.count(breakers);
  const cards = count === 1 ? '1 card breaks' : `${count} cards break`;
  const ids = [companion.id, ...breakers.map((card) => card.id)];
  return issue(`${cards} the companion condition of ${companion.name}`, ids);
}

function invalidCompanions(cards: DeckCard[], limits: FormatLimits): DeckValidationIssue[] {
  return cards.flatMap((card) => {
    if (!cardUtils.isCompanion(card)) {
      return [issue(`Not a companion: ${card.name}`, [card.id])];
    }
    if (limits.bannedAsCompanion?.includes(card.name)) {
      return [issue(`Banned as companion: ${card.name}`, [card.id])];
    }
    return [];
  });
}

function tooMany(cards: DeckCard[]): DeckValidationIssue[] {
  const count = cardUtils.count(cards);
  if (count <= MAX_COMPANIONS) return [];

  const ids = cards.map((card) => card.id);
  return [issue(`${count} companions, allows at most ${MAX_COMPANIONS}`, ids)];
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('companion', 'error', message, deckCardIds);
}
