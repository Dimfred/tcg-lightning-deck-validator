export type DeckValidationRuleId = 'mainboard-size' | 'sideboard-size' | 'copy-limit' | 'legality';

export type DeckValidationSeverity = 'error' | 'warning';

export class DeckValidationIssue {
  constructor(
    readonly ruleId: DeckValidationRuleId,
    readonly severity: DeckValidationSeverity,
    readonly message: string,
    readonly deckCardIds: string[] = [],
  ) {}
}
