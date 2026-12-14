import type { DeckCard, DeckCardGroup } from '../deck.types';
import type { FormatLimits } from '../formats';
import { DeckValidationIssue } from '../issue';
import { RULEBREAKERS } from '../rulebreakers';

const CHOOSES_A_COLOR = /is your commander, choose a color before the game begins/;

export function validate(
  groups: DeckCardGroup[],
  commanders: DeckCard[],
  limits: FormatLimits,
): DeckValidationIssue[] {
  if (!limits.commander || commanders.length === 0) return [];

  const identity = new Set(commanders.flatMap((commander) => commander.colorIdentity));
  // Rulebreakers and "if X is your commander" only work for a Commander commander
  const leaders = limits.commander === 'commander' ? commanders : [];
  const rulebreakers = leaders.flatMap((commander) => RULEBREAKERS[commander.name] ?? []);
  const offColor = groups
    .filter((group) => extraColors(group, identity).length > 0)
    .filter(
      (group) => !rulebreakers.some((rulebreaker) => rulebreaker.anyColorIdentity?.(group.card)),
    );

  const extraColorMatches = leaders.flatMap(extraColorMatch);
  const extraColorCards = offColor.filter((group) =>
    extraColorMatches.some((match) => match(group.card)),
  );
  const chosen = mostCommonExtraColor(extraColorCards, identity);
  return offColor
    .filter((group) => !extraColorCards.includes(group) || !isOnlyColor(group, identity, chosen))
    .map(
      (group) =>
        new DeckValidationIssue(
          'color-identity',
          'error',
          `Outside the ${limits.commander === 'oathbreaker' ? 'oathbreaker' : 'commander'} color identity: ${group.name}`,
          group.deckCardIds,
        ),
    );
}

function extraColors(group: DeckCardGroup, identity: Set<string>): string[] {
  return group.card.colorIdentity.filter((color) => !identity.has(color));
}

// CR 903.4b: "If The Prismatic Piper is your commander, choose a color before the game begins."
function extraColorMatch(commander: DeckCard): ((card: DeckCard) => boolean)[] {
  if (CHOOSES_A_COLOR.test(commander.oracleText ?? '')) return [() => true];
  const match = RULEBREAKERS[commander.name]?.oneExtraColor;
  return match ? [match] : [];
}

// the player chooses the extra color, the one most cards need flags the fewest
function mostCommonExtraColor(groups: DeckCardGroup[], identity: Set<string>): string | null {
  const counts = new Map<string, number>();
  for (const group of groups) {
    const colors = extraColors(group, identity);
    if (colors.length !== 1) continue;
    counts.set(colors[0], (counts.get(colors[0]) ?? 0) + group.amount);
  }
  const [chosen] = [...counts].sort(([, a], [, b]) => b - a)[0] ?? [null];
  return chosen;
}

function isOnlyColor(group: DeckCardGroup, identity: Set<string>, color: string | null): boolean {
  const colors = extraColors(group, identity);
  return colors.length === 1 && colors[0] === color;
}
