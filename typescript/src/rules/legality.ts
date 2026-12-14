import type { DeckCardGroup } from '../deck.types';
import type { DeckFormat } from '../formats';
import { DeckValidationIssue } from '../issue';

export function validate(groups: DeckCardGroup[], format: DeckFormat): DeckValidationIssue[] {
  return groups.flatMap((group) => {
    const status = group.card.legalities[format] ?? 'not_legal';
    if (status === 'legal' || status === 'restricted') return [];

    const message = `${status === 'banned' ? 'Banned' : 'Not legal'}: ${group.name}`;
    return [new DeckValidationIssue('legality', 'error', message, group.deckCardIds)];
  });
}
