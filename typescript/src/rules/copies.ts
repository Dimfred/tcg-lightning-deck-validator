import { cardUtils } from '../card.utils';
import type { DeckCard, DeckCardGroup } from '../deck.types';
import type { DeckFormat, FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

const ALLOWANCE_WORDS: ReadonlyMap<string, number> = new Map(
  ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].map((word, index) => [
    word,
    index + 1,
  ]),
);

export function validate(
  groups: DeckCardGroup[],
  limits: FormatLimits,
  format: DeckFormat,
): DeckValidationIssue[] {
  return groups.flatMap((group) => {
    const restricted = group.cards.some((card) => card.legalities[format] === 'restricted');
    const allowance = restricted ? 1 : allowanceOf(group.card, limits.copies);
    if (group.amount <= allowance) return [];

    const message = `${group.amount} / ${allowance} copies of ${group.name}`;
    return [new DeckValidationIssue('copy-limit', 'error', message, group.deckCardIds)];
  });
}

function allowanceOf(card: DeckCard, max: number): number {
  if (cardUtils.isBasic(card)) return Number.POSITIVE_INFINITY;

  // "A deck can have any number of cards named X." / "... up to seven cards named X." / "... only one card named X."
  const match = card.oracleText?.match(
    /A deck can have (any number of|(?:up to|only) (\w+)) cards? named/,
  );
  if (!match) return max;
  if (!match[2]) return Number.POSITIVE_INFINITY;

  return ALLOWANCE_WORDS.get(match[2]) ?? max;
}
