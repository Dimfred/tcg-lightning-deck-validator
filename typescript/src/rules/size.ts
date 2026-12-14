import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';
import { RULEBREAKERS } from '../rulebreakers';

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  // tournament rules keep the companion in the sideboard, Commander outside the game (CR 903.11)
  const sideboardCards = limits.commander ? deck.sideboard : [...deck.sideboard, ...deck.companion];
  return [...mainboard(deck, limits.mainboard), ...sideboard(sideboardCards, limits.sideboard)];
}

function mainboard(deck: Deck, limit: FormatLimits['mainboard']): DeckValidationIssue[] {
  const count = countCards([...deck.commander, ...deck.mainboard]);
  if (count < limit.min) {
    const message = `${count} / ${limit.min} cards, needs at least ${limit.min}`;
    return [new DeckValidationIssue('mainboard-size', 'warning', message)];
  }
  const noMax = deck.commander.some((card) => RULEBREAKERS[card.name]?.noMaxDeckSize);
  if (limit.max !== undefined && !noMax && count > limit.max) {
    const message = `${count} / ${limit.max} cards, allows at most ${limit.max}`;
    return [new DeckValidationIssue('mainboard-size', 'error', message)];
  }
  return [];
}

function sideboard(cards: DeckCard[], limit: FormatLimits['sideboard']): DeckValidationIssue[] {
  const count = countCards(cards);
  if (!limit || count <= limit.max) return [];

  const message =
    limit.max === 0
      ? `${count} sideboard card${count === 1 ? '' : 's'}, the format has no sideboard`
      : `${count} / ${limit.max} sideboard cards, allows at most ${limit.max}`;
  return [new DeckValidationIssue('sideboard-size', 'error', message)];
}

function countCards(cards: DeckCard[]): number {
  return cards.reduce((sum, card) => sum + card.amount, 0);
}
