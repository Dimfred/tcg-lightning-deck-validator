import type { DeckCard, DeckCardGroup } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';

export function validate(
  groups: DeckCardGroup[],
  commanders: DeckCard[],
  limits: FormatLimits,
): DeckValidationIssue[] {
  if (!limits.commander || commanders.length === 0) return [];

  const identity = new Set(commanders.flatMap((commander) => commander.colorIdentity));
  return groups
    .filter((group) => group.card.colorIdentity.some((color) => !identity.has(color)))
    .map(
      (group) =>
        new DeckValidationIssue(
          'color-identity',
          'error',
          `Outside the commander color identity: ${group.name}`,
          group.deckCardIds,
        ),
    );
}
