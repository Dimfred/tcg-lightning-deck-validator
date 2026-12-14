import { describe, expect, it } from 'bun:test';
import type { DeckCardGroup } from '../../src/deck.types';
import type { FormatLimits } from '../../src/formats';
import * as ruleColorIdentity from '../../src/rules/color-identity';
import { card, group } from '../deck.fixtures';

const limits: FormatLimits = {
  mainboard: { min: 100, max: 100 },
  copies: 1,
  commander: 'commander',
};
const boros = [
  card('red leader', { colorIdentity: ['R'] }),
  card('white partner', { colorIdentity: ['W'] }),
];

describe('rules/color-identity', () => {
  it('skips formats without a commander', () => {
    const blue = group('blue', { colorIdentity: ['U'] });
    expect(
      ruleColorIdentity.validate([blue], boros, { mainboard: { min: 60 }, copies: 4 }),
    ).toEqual([]);
  });

  it('skips a deck without a commander', () => {
    expect(
      ruleColorIdentity.validate([group('blue', { colorIdentity: ['U'] })], [], limits),
    ).toEqual([]);
  });

  it('passes cards inside the combined identity of all commanders', () => {
    const groups = [
      group('colorless', { colorIdentity: [] }),
      group('boros', { colorIdentity: ['R', 'W'] }),
    ];
    expect(ruleColorIdentity.validate(groups, boros, limits)).toEqual([]);
  });

  it('errors on a card outside the identity', () => {
    const izzet = group('izzet', { colorIdentity: ['U', 'R'] });
    expect(ruleColorIdentity.validate([izzet], boros, limits)).toEqual([
      expect.objectContaining({
        ruleId: 'color-identity',
        severity: 'error',
        message: 'Outside the commander color identity: izzet',
        deckCardIds: ['izzet'],
      }),
    ]);
  });

  describe('rulebreakers', () => {
    const black = (typeLine: string, manaValue = 0) =>
      group('black', { typeLine, manaValue, colorIdentity: ['B'] });
    const validate = (commander: string, typeLine: string, manaValue?: number) =>
      ruleColorIdentity.validate(
        [black(typeLine, manaValue)],
        [card(commander, { colorIdentity: ['W'] })],
        limits,
      );

    it.each([
      ['Grizzlegom, Hurloon Hero', 'Land', 0],
      ['Maular, the Next Evolution', 'Creature — Dinosaur', 7],
      ['Maular, the Next Evolution', 'Basic Land — Swamp', 0],
      ['Seluma, Light of Aysen', 'Creature — Angel', 0],
      ['Seluma, Light of Aysen', 'Basic Snow Land — Swamp', 0],
      ['The Everforger', 'Artifact Creature — Construct', 0],
      ['The Everforger', 'Artifact — Equipment', 0],
      ['The Everforger', 'Basic Land — Swamp', 0],
      ['The Unluckiest Planeswalker', 'Enchantment — Aura', 0],
      ['The Unluckiest Planeswalker', 'Basic Land — Swamp', 0],
      ['Tolabow, Loch Rascal', 'Basic Land — Swamp', 0],
      ['Valko Indorian', 'Creature — Phyrexian Horror', 0],
      ['Valko Indorian', 'Basic Land — Swamp', 0],
    ])('%s allows a black %s (mana value %d)', (commander, typeLine, manaValue) => {
      expect(validate(commander, typeLine, manaValue)).toEqual([]);
    });

    it.each([
      [
        'Seluma, Light of Aysen',
        'Avian Changeling',
        'Changeling (This card is every creature type.)\nFlying',
      ],
      [
        'Seluma, Light of Aysen',
        'Changeling Outcast',
        "Changeling\nChangeling Outcast can't block and can't be blocked.",
      ],
      [
        'Valko Indorian',
        'Valiant Changeling',
        'This spell costs {1} less to cast for each creature type among creatures you control.\nChangeling (This card is every creature type.)\nDouble strike',
      ],
      [
        'Valko Indorian',
        'Mistform Ultimus',
        "Mistform Ultimus is every creature type (even if this card isn't on the battlefield).",
      ],
    ])('%s allows the black %s that is every creature type', (commander, name, oracleText) => {
      const changeling = group(name, {
        typeLine: 'Creature — Shapeshifter',
        oracleText,
        colorIdentity: ['B'],
      });
      const leader = card(commander, { colorIdentity: ['W'] });
      expect(ruleColorIdentity.validate([changeling], [leader], limits)).toEqual([]);
    });

    it('flags an Aura that gives every creature type to the creature it enchants (Arachnoform)', () => {
      const aura = group('Arachnoform', {
        typeLine: 'Enchantment — Aura',
        oracleText:
          'Enchant creature\nEnchanted creature gets +2/+2, has reach, and is every creature type.',
        colorIdentity: ['G'],
      });
      const seluma = card('Seluma, Light of Aysen', { colorIdentity: ['W'] });
      const flagged = ruleColorIdentity.validate([aura], [seluma], limits);
      expect(flagged.flatMap((issue) => issue.deckCardIds)).toEqual(['Arachnoform']);
    });

    it.each([
      ['Grizzlegom, Hurloon Hero', 'Creature — Minotaur', 0],
      ['Maular, the Next Evolution', 'Creature — Dinosaur', 6],
      ['Maular, the Next Evolution', 'Sorcery', 7],
      ['Seluma, Light of Aysen', 'Creature — Human', 0],
      ['The Everforger', 'Artifact', 0],
      ['The Everforger', 'Creature — Zombie', 0],
      ['The Unluckiest Planeswalker', 'Enchantment', 0],
      ['Tolabow, Loch Rascal', 'Land — Swamp', 0],
      ['Valko Indorian', 'Creature — Horror', 0],
    ])('%s rejects a black %s (mana value %d)', (commander, typeLine, manaValue) => {
      expect(validate(commander, typeLine, manaValue)).toHaveLength(1);
    });

    describe('Tolabow, Loch Rascal', () => {
      const tolabow = [card('Tolabow, Loch Rascal', { colorIdentity: ['U'] })];
      const spell = (name: string, colorIdentity: string[], typeLine = 'Instant') =>
        group(name, { typeLine, colorIdentity });
      const flagged = (groups: DeckCardGroup[]) =>
        ruleColorIdentity.validate(groups, tolabow, limits).flatMap((issue) => issue.deckCardIds);

      it('allows instants and sorceries with one extra color', () => {
        const groups = [spell('bolt', ['R']), spell('blaze', ['U', 'R'], 'Sorcery')];
        expect(flagged(groups)).toEqual([]);
      });

      it('flags spells of a second extra color, keeping the most common one', () => {
        const groups = [spell('doom', ['B']), spell('bolt', ['R']), spell('blaze', ['R'])];
        expect(flagged(groups)).toEqual(['doom']);
      });

      it('chooses the color among the spells, not the off-color creatures', () => {
        const groups = [
          spell('llanowar', ['G'], 'Creature — Elf'),
          spell('mystic', ['G'], 'Creature — Elf'),
          spell('fyndhorn', ['G'], 'Creature — Elf'),
          spell('doom', ['B']),
          spell('throat', ['B']),
        ];
        expect(flagged(groups)).toEqual(['llanowar', 'mystic', 'fyndhorn']);
      });

      it('flags a spell with two extra colors', () => {
        expect(flagged([spell('bolt', ['R']), spell('charm', ['R', 'G'])])).toEqual(['charm']);
      });

      it('flags an off-color creature next to a spell of the same color', () => {
        const groups = [spell('bolt', ['R']), spell('goblin', ['R'], 'Creature — Goblin')];
        expect(flagged(groups)).toEqual(['goblin']);
      });
    });

    describe('a commander that chooses a color (The Prismatic Piper)', () => {
      const piper = card('The Prismatic Piper', {
        oracleText:
          'If The Prismatic Piper is your commander, choose a color before the game begins. The Prismatic Piper is the chosen color.\nPartner (You can have two commanders if both have partner.)',
      });
      const flagged = (groups: DeckCardGroup[], commanders = [piper]) =>
        ruleColorIdentity
          .validate(groups, commanders, limits)
          .flatMap((issue) => issue.deckCardIds);

      it('allows any card of one color', () => {
        const groups = [
          group('bear', { colorIdentity: ['G'] }),
          group('growth', { colorIdentity: ['G'] }),
        ];
        expect(flagged(groups)).toEqual([]);
      });

      it('flags cards of a second color', () => {
        const groups = [
          group('bear', { colorIdentity: ['G'] }),
          group('growth', { colorIdentity: ['G'] }),
          group('bolt', { colorIdentity: ['R'] }),
        ];
        expect(flagged(groups)).toEqual(['bolt']);
      });

      it('chooses among cards that need only one extra color', () => {
        const groups = [
          group('shinobi', { colorIdentity: ['U', 'B'] }),
          group('thief', { colorIdentity: ['U', 'B'] }),
          group('drown', { colorIdentity: ['U', 'B'] }),
          group('bolt', { colorIdentity: ['R'] }),
          group('abrade', { colorIdentity: ['R'] }),
        ];
        expect(flagged(groups)).toEqual(['shinobi', 'thief', 'drown']);
      });

      it('chooses the color most cards need, counting the amount of a row', () => {
        const groups = [
          group('island', { typeLine: 'Basic Land — Island', colorIdentity: ['U'], amount: 30 }),
          group('llanowar', { colorIdentity: ['G'] }),
          group('mystic', { colorIdentity: ['G'] }),
        ];
        expect(flagged(groups)).toEqual(['llanowar', 'mystic']);
      });

      it.each([
        [
          'Oona, Queen of the Fae',
          'Flying\n{X}{U/B}: Choose a color. Target opponent exiles the top X cards of their library.',
        ],
        ['Test Painter', 'As Test Painter enters, choose a color.'],
      ])('gives %s, which chooses a color only in play, no extra color', (name, oracleText) => {
        const commander = card(name, { oracleText, colorIdentity: ['U', 'B'] });
        expect(flagged([group('bolt', { colorIdentity: ['R'] })], [commander])).toEqual(['bolt']);
      });

      it('adds the chosen color to the identity of the partner', () => {
        const partner = card('partner', { colorIdentity: ['U'] });
        const groups = [group('kicker', { colorIdentity: ['U', 'G'] })];
        expect(flagged(groups, [piper, partner])).toEqual([]);
      });

      it('chooses a color when the Piper is the second commander', () => {
        const partner = card('partner', { colorIdentity: ['U'] });
        const groups = [group('llanowar', { colorIdentity: ['G'] })];
        expect(flagged(groups, [partner, piper])).toEqual([]);
      });
    });

    it('flags off-color cards under a rulebreaker without a color identity exception', () => {
      const whtz = [card('Whtz, the Bibliophile', { colorIdentity: ['U'] })];
      expect(ruleColorIdentity.validate([black('Creature — Zombie')], whtz, limits)).toEqual([
        expect.objectContaining({ ruleId: 'color-identity' }),
      ]);
    });

    it('ignores a rulebreaker that leads an oathbreaker deck (The Unluckiest Planeswalker)', () => {
      const oathbreaker: FormatLimits = { ...limits, commander: 'oathbreaker' };
      const unluckiest = [card('The Unluckiest Planeswalker', { colorIdentity: ['W'] })];
      expect(
        ruleColorIdentity.validate([black('Enchantment — Aura')], unluckiest, oathbreaker),
      ).toEqual([expect.objectContaining({ ruleId: 'color-identity' })]);
    });

    it('gives an oathbreaker that chooses a color no extra color', () => {
      const oathbreaker: FormatLimits = { ...limits, commander: 'oathbreaker' };
      const chooser = card('chooser', {
        oracleText: 'If chooser is your commander, choose a color before the game begins.',
        colorIdentity: ['W'],
      });
      expect(ruleColorIdentity.validate([black('Instant')], [chooser], oathbreaker)).toHaveLength(
        1,
      );
    });

    it('applies the rulebreaker of the partner too', () => {
      const commanders = [
        card('leader', { colorIdentity: ['W'] }),
        card('Seluma, Light of Aysen', { colorIdentity: ['W'] }),
      ];
      expect(ruleColorIdentity.validate([black('Creature — Angel')], commanders, limits)).toEqual(
        [],
      );
    });
  });

  // CR 903.12e: "any number of basic lands of one basic land type of their choice"
  describe('brawl with a colorless commander', () => {
    const brawlLimits: FormatLimits = { ...limits, commander: 'brawl' };
    const colorless = [card('Karn', { colorIdentity: [] })];
    const basic = (name: string, type: string, amount = 1) =>
      group(name, { typeLine: `Basic Land — ${type}`, colorIdentity: ['G'], amount });
    const messages = (
      groups: DeckCardGroup[],
      commanders = colorless,
      formatLimits = brawlLimits,
    ) => ruleColorIdentity.validate(groups, commanders, formatLimits).map((issue) => issue.message);

    it('allows basics of one type, snow basics share it', () => {
      const groups = [basic('Forest', 'Forest', 30), basic('Snow-Covered Forest', 'Forest')];
      expect(messages(groups)).toEqual([]);
    });

    it('flags the basics of a second type, the type with more cards is the choice', () => {
      const groups = [basic('Forest', 'Forest', 30), basic('Mountain', 'Mountain', 2)];
      expect(messages(groups)).toEqual(['Outside the commander color identity: Mountain']);
    });

    it('still flags a colored nonbasic', () => {
      const groups = [group('bear', { colorIdentity: ['G'] })];
      expect(messages(groups)).toEqual(['Outside the commander color identity: bear']);
    });

    it('keeps the basics out with a colored commander', () => {
      const red = [card('leader', { colorIdentity: ['R'] })];
      expect(messages([basic('Forest', 'Forest')], red)).toEqual([
        'Outside the commander color identity: Forest',
      ]);
    });

    it('keeps the basics out in Commander', () => {
      expect(messages([basic('Forest', 'Forest')], colorless, limits)).toEqual([
        'Outside the commander color identity: Forest',
      ]);
    });
  });
});
