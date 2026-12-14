import { cardUtils } from '../card.utils';
import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';
import { RULEBREAKERS } from '../rulebreakers';

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  // tournament rules keep the companion in the sideboard, Commander variants outside the game (CR 903.11)
  const isCommander = limits.commander === 'commander';
  const outsideTheGame =
    isCommander || limits.commander === 'paupercommander' || limits.commander === 'brawl';
  const sideboardCards = outsideTheGame ? deck.sideboard : [...deck.sideboard, ...deck.companion];
  return [
    ...mainboard(deck, limits.mainboard, isCommander),
    ...sideboard(sideboardCards, limits.sideboard),
  ];
}

// Rulebreakers are commanders, Oathbreaker has none
function mainboard(
  deck: Deck,
  limit: FormatLimits['mainboard'],
  isCommander: boolean,
): DeckValidationIssue[] {
  const count = cardUtils.count([...deck.commander, ...deck.mainboard]);
  if (count < limit.min) {
    const message = `${count} / ${limit.min} cards, needs at least ${limit.min}`;
    return [new DeckValidationIssue('mainboard-size', 'warning', message)];
  }
  const noMax =
    isCommander && deck.commander.some((card) => RULEBREAKERS[card.name]?.noMaxDeckSize);
  if (limit.max !== undefined && !noMax && count > limit.max) {
    const message = `${count} / ${limit.max} cards, allows at most ${limit.max}`;
    return [new DeckValidationIssue('mainboard-size', 'error', message)];
  }
  return [];
}

function sideboard(cards: DeckCard[], limit: FormatLimits['sideboard']): DeckValidationIssue[] {
  const count = cardUtils.count(cards);
  if (!limit || count <= limit.max) return [];

  if (limit.max === 0) {
    const message = `${count} sideboard card${count === 1 ? '' : 's'}, the format has no sideboard`;
    const ids = cards.map((card) => card.id);
    return [new DeckValidationIssue('sideboard-size', 'error', message, ids)];
  }
  const message = `${count} / ${limit.max} sideboard cards, allows at most ${limit.max}`;
  return [new DeckValidationIssue('sideboard-size', 'error', message)];
}
