import { cardUtils } from './card.utils';
import type { Deck, DeckCard, DeckCardGroup } from './deck.types';
import { type DeckFormat, FORMATS, type FormatLimits } from './formats';
import type { DeckValidationIssue } from './issue';
import * as ruleColorIdentity from './rules/color-identity';
import * as ruleCommander from './rules/commander';
import * as ruleCompanion from './rules/companion';
import * as ruleCopies from './rules/copies';
import * as ruleLegality from './rules/legality';
import * as ruleOathbreaker from './rules/oathbreaker';
import * as ruleSize from './rules/size';

export class Rules {
  private readonly deck: Deck;
  private readonly groups: DeckCardGroup[];
  private readonly unknownCompanions: DeckCard[];

  // CR 702.139a: the companion is revealed from the sideboard (outside the game in Commander),
  // with several Companion cards there it's unknown which one is the companion, none is checked
  constructor(deck: Deck) {
    const candidates =
      deck.companion.length > 0 ? [] : deck.sideboard.filter((card) => cardUtils.isCompanion(card));
    const distinct = new Set(candidates.map((card) => card.oracleId)).size;
    this.deck = distinct === 1 ? this.withSideboardCompanion(deck, candidates[0]) : deck;
    this.unknownCompanions = distinct > 1 ? candidates : [];
    this.groups = this.groupByOracleId();
  }

  private withSideboardCompanion(deck: Deck, companion: DeckCard): Deck {
    const sideboard = deck.sideboard.flatMap((card) => {
      if (card !== companion) return [card];
      return card.amount > 1 ? [{ ...card, amount: card.amount - 1 }] : [];
    });
    return { ...deck, sideboard, companion: [{ ...companion, amount: 1 }] };
  }

  validate(format: DeckFormat): DeckValidationIssue[] {
    const limits: FormatLimits = FORMATS[format];
    // the commander rule checks the PDH commander's rarity
    const commanderFallback = new Set(
      limits.commander === 'paupercommander'
        ? this.deck.commander.map((card) => card.oracleId)
        : [],
    );

    return [
      ...ruleLegality.validate(this.groups, format, commanderFallback),
      ...ruleSize.validate(this.deck, limits),
      ...ruleCopies.validate(this.groups, limits, format),
      ...ruleCommander.validate(this.deck, limits),
      ...ruleOathbreaker.validate(this.deck, limits),
      ...this.colorIdentity(limits),
      ...ruleCompanion.validate(this.deck, limits, this.unknownCompanions),
    ];
  }

  // the oathbreaker rule checks each signature spell against its own oathbreaker
  private colorIdentity(limits: FormatLimits): DeckValidationIssue[] {
    const { commander } = this.deck;
    if (limits.commander !== 'oathbreaker') {
      return ruleColorIdentity.validate(this.groups, commander, limits);
    }

    const commandZone = new Set(commander.map((card) => card.oracleId));
    const groups = this.groups.filter((group) => !commandZone.has(group.card.oracleId));
    return ruleColorIdentity.validate(
      groups,
      commander.filter(ruleOathbreaker.isOathbreaker),
      limits,
    );
  }

  // the oracle id is the one identity every printing of a card shares
  private groupByOracleId(): DeckCardGroup[] {
    const groups = new Map<string, DeckCardGroup>();
    const { commander, mainboard, sideboard, companion } = this.deck;
    for (const card of [...commander, ...mainboard, ...sideboard, ...companion]) {
      const group = groups.get(card.oracleId);
      if (!group) {
        groups.set(card.oracleId, {
          name: card.name,
          card,
          cards: [card],
          amount: card.amount,
          deckCardIds: [card.id],
        });
        continue;
      }

      group.cards.push(card);
      group.amount += card.amount;
      group.deckCardIds.push(card.id);
    }
    return [...groups.values()];
  }
}
