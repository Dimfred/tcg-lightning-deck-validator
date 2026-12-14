import type { Deck } from './Deck.types';

export type DeckValidationRuleId = 'mainboard-size' | 'sideboard-size' | 'copy-limit' | 'legality';

export type DeckValidationSeverity = 'error' | 'warning';

export interface DeckValidationIssue {
  ruleId: DeckValidationRuleId;
  severity: DeckValidationSeverity;
  message: string;
  deckCardIds: string[];
}

export type DeckValidationRule = (deck: Deck) => DeckValidationIssue[];
