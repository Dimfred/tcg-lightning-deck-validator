import type { DeckCard, DeckCardGroup, DeckCardLegality } from '../deck.types';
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
    const illegal = group.cards.flatMap((card) => {
      const status = statusOf(card, format, commanderFallback);
      return status === 'legal' || status === 'restricted' ? [] : [{ card, status }];
    });
    if (illegal.length === 0) return [];

    const message = `${illegal[0].status === 'banned' ? 'Banned' : 'Not legal'}: ${group.name}`;
    const deckCardIds = illegal.map(({ card }) => card.id);
    return [new DeckValidationIssue('legality', 'error', message, deckCardIds)];
  });
}

function statusOf(
  card: DeckCard,
  format: DeckFormat,
  commanderFallback: ReadonlySet<string>,
): DeckCardLegality {
  const own = card.legalities[format] ?? 'not_legal';
  const fallback = own === 'not_legal' && commanderFallback.has(card.oracleId);
  return fallback ? (card.legalities.commander ?? 'not_legal') : own;
}
