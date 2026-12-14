import type { Deck, DeckCardGroup } from './deck.types';
import { type DeckFormat, FORMATS } from './formats';
import type { DeckValidationIssue } from './issue';
import * as ruleColorIdentity from './rules/color-identity';
import * as ruleCommander from './rules/commander';
import * as ruleCompanion from './rules/companion';
import * as ruleCopies from './rules/copies';
import * as ruleLegality from './rules/legality';
import * as ruleSize from './rules/size';

export class Rules {
  private readonly groups: DeckCardGroup[];

  constructor(private readonly deck: Deck) {
    this.groups = this.groupByOracleId();
  }

  validate(format: DeckFormat): DeckValidationIssue[] {
    const limits = FORMATS[format];

    return [
      ...ruleLegality.validate(this.groups, format),
      ...ruleSize.validate(this.deck, limits),
      ...ruleCopies.validate(this.groups, limits),
      ...ruleCommander.validate(this.deck, limits),
      ...ruleColorIdentity.validate(this.groups, this.deck.commander, limits),
      ...ruleCompanion.validate(this.deck, limits),
    ];
  }

  // reversible printings ("Steam Vents // Steam Vents") share the oracle id, not the name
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
