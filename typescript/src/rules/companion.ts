import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

// CR 103.2b
const MAX_COMPANIONS = 1;
const COMPANION_LINE = /^Companion — /m;

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  return [...invalidCompanions(deck.companion, limits), ...tooMany(deck.companion)];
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
