import type { Deck } from './deck.types';
import { type DeckFormat, FORMATS } from './formats';
import type { DeckValidationIssue } from './issue';
import { Rules } from './rules';

export class TCGLightningDeckValidator {
  static supports(format: string): format is DeckFormat {
    return Object.hasOwn(FORMATS, format);
  }

  constructor(private readonly format: DeckFormat) {}

  validate(deck: Deck): DeckValidationIssue[] {
    return new Rules(deck).validate(this.format);
  }
}
