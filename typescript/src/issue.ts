export type DeckValidationRuleId =
  | 'mainboard-size'
  | 'sideboard-size'
  | 'copy-limit'
  | 'legality'
  | 'commander'
  | 'color-identity'
  | 'companion';

export type DeckValidationSeverity = 'error' | 'warning';

export class DeckValidationIssue {
  readonly deckCardIds: string[];

  // a sideboard row split into companion + sideboard copies reaches a rule twice with the same id
  constructor(
    readonly ruleId: DeckValidationRuleId,
    readonly severity: DeckValidationSeverity,
    readonly message: string,
    deckCardIds: string[] = [],
  ) {
    this.deckCardIds = [...new Set(deckCardIds)];
  }
}
