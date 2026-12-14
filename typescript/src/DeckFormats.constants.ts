import { deckRulesUtils } from './DeckRules.utils';
import type { DeckValidationRule } from './DeckValidation.types';

export const DECK_FORMAT_RULES = {
  pauper: [
    deckRulesUtils.mainboardSize(60),
    deckRulesUtils.sideboardSize(15),
    deckRulesUtils.copyLimit(4),
  ],
} as const satisfies Record<string, readonly DeckValidationRule[]>;

export type DeckFormat = keyof typeof DECK_FORMAT_RULES;
