import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  return [...mainboard(deck, limits.mainboard), ...sideboard(deck, limits.sideboard)];
}

function mainboard(deck: Deck, limit: FormatLimits['mainboard']): DeckValidationIssue[] {
  const count = countCards([...deck.commander, ...deck.mainboard]);
  if (count < limit.min) {
    const message = `${count} / ${limit.min} cards, needs at least ${limit.min}`;
    return [new DeckValidationIssue('mainboard-size', 'warning', message)];
  }
  if (limit.max !== undefined && count > limit.max) {
    const message = `${count} / ${limit.max} cards, allows at most ${limit.max}`;
    return [new DeckValidationIssue('mainboard-size', 'error', message)];
  }
  return [];
}

function sideboard(deck: Deck, limit: FormatLimits['sideboard']): DeckValidationIssue[] {
  const count = countCards(deck.sideboard);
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
