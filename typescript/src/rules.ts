import type { Deck, DeckCardGroup } from './deck.types';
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
  private readonly groups: DeckCardGroup[];

  constructor(private readonly deck: Deck) {
    this.groups = this.groupByOracleId();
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
      ...ruleCompanion.validate(this.deck, limits),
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
          amount: card.amount,
          deckCardIds: [card.id],
        });
        continue;
      }

      group.amount += card.amount;
      group.deckCardIds.push(card.id);
    }
    return [...groups.values()];
  }
}
