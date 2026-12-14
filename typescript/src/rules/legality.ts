import type { DeckCardGroup } from '../deck.types';
import type { DeckFormat } from '../formats';
import { DeckValidationIssue } from '../issue';

// rarityExempt: cards whose rarity another rule checks, Scryfall marks PDH's uncommon commanders
// not_legal; Vintage still bans the ante, Conspiracy and removed cards and rejects Un cards
export function validate(
  groups: DeckCardGroup[],
  format: DeckFormat,
  rarityExempt: ReadonlySet<string> = new Set(),
): DeckValidationIssue[] {
  return groups.flatMap((group) => {
    const { legalities, oracleId } = group.card;
    const own = legalities[format] ?? 'not_legal';
    const exempt = own === 'not_legal' && rarityExempt.has(oracleId);
    const status = exempt ? (legalities.vintage ?? 'not_legal') : own;
    if (status === 'legal' || status === 'restricted') return [];

    const message = `${status === 'banned' ? 'Banned' : 'Not legal'}: ${group.name}`;
    return [new DeckValidationIssue('legality', 'error', message, group.deckCardIds)];
  });
}
