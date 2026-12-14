import type { DeckCard, DeckCardGroup } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';
import { RULEBREAKERS, type Rulebreaker } from '../rulebreakers';

export function validate(
  groups: DeckCardGroup[],
  commanders: DeckCard[],
  limits: FormatLimits,
): DeckValidationIssue[] {
  if (!limits.commander || commanders.length === 0) return [];

  const identity = new Set(commanders.flatMap((commander) => commander.colorIdentity));
  const rulebreakers = commanders.flatMap((commander) => RULEBREAKERS[commander.name] ?? []);
  const offColor = groups
    .filter((group) => extraColors(group, identity).length > 0)
    .filter(
      (group) => !rulebreakers.some((rulebreaker) => rulebreaker.anyColorIdentity?.(group.card)),
    );

  const extraColorCards = offColor.filter((group) => allowsExtraColor(rulebreakers, group));
  const chosen = mostCommonExtraColor(extraColorCards, identity);
  return offColor
    .filter((group) => !extraColorCards.includes(group) || !isOnlyColor(group, identity, chosen))
    .map(
      (group) =>
        new DeckValidationIssue(
          'color-identity',
          'error',
          `Outside the commander color identity: ${group.name}`,
          group.deckCardIds,
        ),
    );
}

function extraColors(group: DeckCardGroup, identity: Set<string>): string[] {
  return group.card.colorIdentity.filter((color) => !identity.has(color));
}

function allowsExtraColor(rulebreakers: Rulebreaker[], group: DeckCardGroup): boolean {
  return rulebreakers.some((rulebreaker) => rulebreaker.oneExtraColor?.(group.card));
}

// the player chooses the extra color, the one most cards need flags the fewest
function mostCommonExtraColor(groups: DeckCardGroup[], identity: Set<string>): string | null {
  const counts = new Map<string, number>();
  for (const group of groups) {
    const colors = extraColors(group, identity);
    if (colors.length !== 1) continue;
    counts.set(colors[0], (counts.get(colors[0]) ?? 0) + 1);
  }
  const [chosen] = [...counts].sort(([, a], [, b]) => b - a)[0] ?? [null];
  return chosen;
}

function isOnlyColor(group: DeckCardGroup, identity: Set<string>, color: string | null): boolean {
  const colors = extraColors(group, identity);
  return colors.length === 1 && colors[0] === color;
}
