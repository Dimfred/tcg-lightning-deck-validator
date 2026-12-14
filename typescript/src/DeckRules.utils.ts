import type { DeckCard } from './Deck.types';
import type {
  DeckValidationIssue,
  DeckValidationRule,
  DeckValidationRuleId,
  DeckValidationSeverity,
} from './DeckValidation.types';

const COPY_ALLOWANCE_WORDS: ReadonlyMap<string, number> = new Map(
  ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].map((word, index) => [
    word,
    index + 1,
  ]),
);

class DeckRulesUtils {
  mainboardSize(min: number, max?: number): DeckValidationRule {
    return (deck) => {
      const count = this.count(deck.mainboard);
      if (count < min) {
        return [
          this.issue('mainboard-size', 'warning', `${count} / ${min} cards, needs at least ${min}`),
        ];
      }
      if (max !== undefined && count > max) {
        return [
          this.issue('mainboard-size', 'error', `${count} / ${max} cards, allows at most ${max}`),
        ];
      }
      return [];
    };
  }

  sideboardSize(max: number): DeckValidationRule {
    return (deck) => {
      const count = this.count(deck.sideboard);
      if (count <= max) return [];

      const message = `${count} / ${max} sideboard cards, allows at most ${max}`;
      return [this.issue('sideboard-size', 'error', message)];
    };
  }

  copyLimit(max: number): DeckValidationRule {
    return (deck) =>
      this.groupByOracle([...deck.mainboard, ...deck.sideboard]).flatMap((group) => {
        const count = this.count(group);
        const allowance = this.copyAllowance(group[0], max);
        if (count <= allowance) return [];

        const message = `${count} / ${allowance} copies of ${group[0].name}`;
        return [this.issue('copy-limit', 'error', message, this.ids(group))];
      });
  }

  legality(format: string): DeckValidationRule {
    return (deck) =>
      this.groupByOracle([...deck.mainboard, ...deck.sideboard]).flatMap((group) => {
        const status = group[0].legalities[format] ?? 'not_legal';
        if (status === 'legal' || status === 'restricted') return [];

        const message = `${status === 'banned' ? 'Banned' : 'Not legal'}: ${group[0].name}`;
        return [this.issue('legality', 'error', message, this.ids(group))];
      });
  }

  private copyAllowance(card: DeckCard, max: number): number {
    const supertypes = card.typeLine.split('—')[0];
    if (supertypes.includes('Basic')) return Number.POSITIVE_INFINITY;

    // "A deck can have any number of cards named X." / "... up to seven cards named X." / "... only one card named X."
    const match = card.oracleText?.match(
      /A deck can have (any number of|(?:up to|only) (\w+)) cards? named/,
    );
    if (!match) return max;
    if (!match[2]) return Number.POSITIVE_INFINITY;

    return COPY_ALLOWANCE_WORDS.get(match[2]) ?? max;
  }

  private groupByOracle(cards: DeckCard[]): DeckCard[][] {
    const groups = new Map<string, DeckCard[]>();
    for (const card of cards) {
      groups.set(card.oracleId, [...(groups.get(card.oracleId) ?? []), card]);
    }
    return [...groups.values()];
  }

  private count(cards: DeckCard[]): number {
    return cards.reduce((sum, card) => sum + card.amount, 0);
  }

  private ids(cards: DeckCard[]): string[] {
    return cards.map((card) => card.id);
  }

  private issue(
    ruleId: DeckValidationRuleId,
    severity: DeckValidationSeverity,
    message: string,
    deckCardIds: string[] = [],
  ): DeckValidationIssue {
    return { ruleId, severity, message, deckCardIds };
  }
}

export const deckRulesUtils = new DeckRulesUtils();
