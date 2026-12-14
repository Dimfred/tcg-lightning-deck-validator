import type { DeckCardGroup } from '../deck.types';
import type { DeckFormat } from '../formats';
import { DeckValidationIssue } from '../issue';

// vintageFallback: cards whose rarity another rule checks, Scryfall marks PDH's uncommon commanders
// not_legal; Vintage still bans the ante, Conspiracy and removed cards and rejects Un cards
export function validate(
  groups: DeckCardGroup[],
  format: DeckFormat,
  vintageFallback: ReadonlySet<string> = new Set(),
): DeckValidationIssue[] {
  return groups.flatMap((group) => {
    const { legalities, oracleId } = group.card;
    const own = legalities[format] ?? 'not_legal';
    const fallback = own === 'not_legal' && vintageFallback.has(oracleId);
    const status = fallback ? (legalities.vintage ?? 'not_legal') : own;
    if (status === 'legal' || status === 'restricted') return [];

    const message = `${status === 'banned' ? 'Banned' : 'Not legal'}: ${group.name}`;
    return [new DeckValidationIssue('legality', 'error', message, group.deckCardIds)];
  });
}
