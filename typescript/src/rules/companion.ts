import type { Deck } from '../deck.types';
import { DeckValidationIssue } from '../issue';

// CR 103.2b
const MAX_COMPANIONS = 1;
const COMPANION_LINE = /^Companion — /m;

export function validate(deck: Deck): DeckValidationIssue[] {
  const notCompanions = deck.companion
    .filter((card) => !COMPANION_LINE.test(card.oracleText ?? ''))
    .map((card) => issue(`Not a companion: ${card.name}`, [card.id]));

  const count = deck.companion.reduce((sum, card) => sum + card.amount, 0);
  if (count <= MAX_COMPANIONS) return notCompanions;

  const ids = deck.companion.map((card) => card.id);
  return [...notCompanions, issue(`${count} companions, allows at most ${MAX_COMPANIONS}`, ids)];
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('companion', 'error', message, deckCardIds);
}
