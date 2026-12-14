import type { Deck } from './Deck.types';
import { DECK_FORMAT_RULES, type DeckFormat } from './DeckFormats.constants';
import { deckRulesUtils } from './DeckRules.utils';
import type { DeckValidationIssue, DeckValidationRule } from './DeckValidation.types';

export class TCGLightningDeckValidator {
  private readonly rules: readonly DeckValidationRule[];

  static supports(format: string): format is DeckFormat {
    return Object.hasOwn(DECK_FORMAT_RULES, format);
  }

  constructor(format: DeckFormat) {
    this.rules = [deckRulesUtils.legality(format), ...DECK_FORMAT_RULES[format]];
  }

  validate(deck: Deck): DeckValidationIssue[] {
    return this.rules.flatMap((rule) => rule(deck));
  }
}
