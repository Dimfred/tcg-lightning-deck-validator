import { cardUtils } from '../card.utils';
import type { Deck, DeckCard } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';
import { type Pairing, pairs, partner, partnerWith } from '../pairings';

const MAX_OATHBREAKERS = 2;
// 906.3b: "If using the Partner mechanic, you may have two Oathbreakers"
const PAIRINGS: readonly Pairing[] = [partner, partnerWith];

export function validate(deck: Deck, limits: FormatLimits): DeckValidationIssue[] {
  if (limits.commander !== 'oathbreaker') return [];

  const cards = deck.commander.flatMap((card) => Array<DeckCard>(card.amount).fill(card));
  const leaders = cards.filter(isOathbreaker);
  const invalid = invalidCards(deck.commander);
  if (leaders.length === 0) {
    return [new DeckValidationIssue('commander', 'warning', 'No oathbreaker'), ...invalid];
  }

  return [
    ...invalid,
    ...pairing(leaders),
    ...signatureSpells(leaders, cards.filter(isSignatureSpell)),
  ];
}

// 906.3a: a double-faced card leads only with a planeswalker front face, the deck card holds the front
export function isOathbreaker(card: DeckCard): boolean {
  return cardUtils.types(card).includes('Planeswalker');
}

function isSignatureSpell(card: DeckCard): boolean {
  const types = cardUtils.types(card);
  return types.includes('Instant') || types.includes('Sorcery');
}

function invalidCards(cards: DeckCard[]): DeckValidationIssue[] {
  return cards
    .filter((card) => !isOathbreaker(card) && !isSignatureSpell(card))
    .map((card) => issue(`Not an oathbreaker or signature spell: ${card.name}`, [card.id]));
}

function pairing(leaders: DeckCard[]): DeckValidationIssue[] {
  const ids = [...new Set(leaders.map((card) => card.id))];
  if (leaders.length > MAX_OATHBREAKERS) {
    return [issue(`${leaders.length} oathbreakers, allows at most ${MAX_OATHBREAKERS}`, ids)];
  }
  if (leaders.length < 2) return [];

  const [first, second] = leaders;
  if (pairs(PAIRINGS, first, second)) return [];
  return [issue(`${first.name} and ${second.name} can't be oathbreakers together`, ids)];
}

// 906.4b: every oathbreaker gets one signature spell inside its own color identity
function signatureSpells(leaders: DeckCard[], spells: DeckCard[]): DeckValidationIssue[] {
  const ids = [...new Set(spells.map((card) => card.id))];
  const outside = [...new Set(spells)].filter(
    (spell) => !leaders.some((leader) => fits(spell, leader)),
  );
  const issues = outside.map((spell) =>
    issue(`Signature spell outside the oathbreaker color identity: ${spell.name}`, [spell.id]),
  );
  if (leaders.length > MAX_OATHBREAKERS) return issues;
  if (spells.length < leaders.length) {
    const message = `${spells.length} / ${leaders.length} signature spells`;
    return [new DeckValidationIssue('commander', 'warning', message, ids), ...issues];
  }
  if (spells.length > leaders.length) {
    const message = `${spells.length} signature spells, allows ${leaders.length}`;
    return [issue(message, ids), ...issues];
  }
  if (issues.length > 0 || assignable(leaders, spells)) return issues;
  return [
    issue(`${spells.map((spell) => spell.name).join(' and ')} need the same oathbreaker`, ids),
  ];
}

function assignable([first, second]: DeckCard[], [spellA, spellB]: DeckCard[]): boolean {
  if (!second) return true;
  return (
    (fits(spellA, first) && fits(spellB, second)) || (fits(spellA, second) && fits(spellB, first))
  );
}

function fits(spell: DeckCard, leader: DeckCard): boolean {
  return spell.colorIdentity.every((color) => leader.colorIdentity.includes(color));
}

function issue(message: string, deckCardIds: string[]): DeckValidationIssue {
  return new DeckValidationIssue('commander', 'error', message, deckCardIds);
}
