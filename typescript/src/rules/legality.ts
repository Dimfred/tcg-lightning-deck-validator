import type { DeckCardGroup } from '../deck.types';
import type { DeckFormat } from '../formats';
import { DeckValidationIssue } from '../issue';

// commanderFallback: cards whose rarity another rule checks, Scryfall marks PDH's uncommon commanders
// not_legal; Commander still bans the ante and Conspiracy cards, rejects Un cards and allows the
// Unfinity sticker / Attraction cards like PDH (Vintage bans those)
export function validate(
  groups: DeckCardGroup[],
  format: DeckFormat,
  commanderFallback: ReadonlySet<string> = new Set(),
): DeckValidationIssue[] {
  return groups.flatMap((group) => {
    const { legalities, oracleId } = group.card;
    const own = legalities[format] ?? 'not_legal';
    const fallback = own === 'not_legal' && commanderFallback.has(oracleId);
    const status = fallback ? (legalities.commander ?? 'not_legal') : own;
    if (status === 'legal' || status === 'restricted') return [];

    const message = `${status === 'banned' ? 'Banned' : 'Not legal'}: ${group.name}`;
    return [new DeckValidationIssue('legality', 'error', message, group.deckCardIds)];
  });
}
