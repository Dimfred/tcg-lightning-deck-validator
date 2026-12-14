import type { DeckCardGroup } from '../deck.types';
import type { DeckFormat } from '../formats';
import { DeckValidationIssue } from '../issue';

// bannedOnly: cards whose legality another rule decides, Scryfall marks PDH's uncommon commanders not_legal
export function validate(
  groups: DeckCardGroup[],
  format: DeckFormat,
  bannedOnly: ReadonlySet<string> = new Set(),
): DeckValidationIssue[] {
  return groups.flatMap((group) => {
    const status = group.card.legalities[format] ?? 'not_legal';
    if (status === 'legal' || status === 'restricted') return [];
    if (status !== 'banned' && bannedOnly.has(group.card.oracleId)) return [];

    const message = `${status === 'banned' ? 'Banned' : 'Not legal'}: ${group.name}`;
    return [new DeckValidationIssue('legality', 'error', message, group.deckCardIds)];
  });
}
