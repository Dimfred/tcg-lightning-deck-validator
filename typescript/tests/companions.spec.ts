import { describe, expect, it } from 'bun:test';
import { COMPANIONS } from '../src/companions';
import type { DeckCard } from '../src/deck.types';
import { card } from './deck.fixtures';

const breaking = (companion: string, startingDeck: DeckCard[]) =>
  COMPANIONS[companion].breakingCards?.(startingDeck).map((breaker) => breaker.id);

const land = { typeLine: 'Land' };

describe('companions', () => {
  const rows: [string, Partial<DeckCard>, Partial<DeckCard>][] = [
    ['Gyruda, Doom of Depths', { manaValue: 2 }, { manaValue: 3 }],
    ['Jegantha, the Wellspring', { manaCost: '{1}{R}{G}' }, { manaCost: '{R}{R}' }],
    ['Jegantha, the Wellspring', { manaCost: '{R/G}{G}' }, { manaCost: '{R/G}{R/G}' }],
    ['Jegantha, the Wellspring', { manaCost: null }, { manaCost: '{X}{X}{R}' }],
    ['Jegantha, the Wellspring', { manaCost: '{1}{R} // {U}' }, { manaCost: '{1}{R} // {1}{U}' }],
    [
      'Kaheera, the Orphanguard',
      { typeLine: 'Creature — Cat Warrior' },
      { typeLine: 'Creature — Human' },
    ],
    [
      'Kaheera, the Orphanguard',
      { typeLine: 'Instant' },
      { typeLine: 'Artifact Creature — Golem' },
    ],
    [
      'Kaheera, the Orphanguard',
      {
        typeLine: 'Creature — Shapeshifter',
        oracleText: 'Changeling (This card is every creature type.)',
      },
      { typeLine: 'Creature — Shapeshifter' },
    ],
    [
      'Kaheera, the Orphanguard',
      {
        name: 'Mistform Ultimus',
        typeLine: 'Legendary Creature — Illusion',
        oracleText:
          "Mistform Ultimus is every creature type (even if this card isn't on the battlefield).",
      },
      { typeLine: 'Creature — Illusion' },
    ],
    ['Keruga, the Macrosage', { manaValue: 3 }, { manaValue: 2 }],
    ['Keruga, the Macrosage', land, { manaValue: 0 }],
    ['Lurrus of the Dream-Den', { manaValue: 2 }, { manaValue: 3 }],
    [
      'Lurrus of the Dream-Den',
      { typeLine: 'Instant', manaValue: 5 },
      { typeLine: 'Artifact', manaValue: 3 },
    ],
    ['Obosh, the Preypiercer', { manaValue: 3 }, { manaValue: 2 }],
    ['Obosh, the Preypiercer', land, { manaValue: 0 }],
  ];

  it.each(rows)('%s passes %o and flags %o', (companion, passing, breaker) => {
    const startingDeck = [card('pass', passing), card('break', breaker)];
    expect(breaking(companion, startingDeck)).toEqual(['break']);
  });

  it.each(['Cat', 'Elemental', 'Nightmare', 'Dinosaur', 'Beast'])(
    'Kaheera, the Orphanguard passes a %s',
    (type) => {
      const startingDeck = [card('pass', { typeLine: `Creature — ${type}` })];
      expect(breaking('Kaheera, the Orphanguard', startingDeck)).toEqual([]);
    },
  );

  describe('Umori, the Collector', () => {
    it('passes nonland cards that share a card type', () => {
      const startingDeck = [
        card('bear'),
        card('golem', { typeLine: 'Artifact Creature — Golem' }),
        card('island', land),
      ];
      expect(breaking('Umori, the Collector', startingDeck)).toEqual([]);
    });

    it('passes a split card with the shared type on its second half (CR 709.4c)', () => {
      const startingDeck = [
        card('rite', { typeLine: 'Sorcery', amount: 2 }),
        card('Commit // Memory', { typeLine: 'Instant // Sorcery' }),
      ];
      expect(breaking('Umori, the Collector', startingDeck)).toEqual([]);
    });

    it('flags the cards without the most common card type', () => {
      const startingDeck = [
        card('bear', { amount: 2 }),
        card('bolt', { typeLine: 'Instant' }),
        card('island', land),
      ];
      expect(breaking('Umori, the Collector', startingDeck)).toEqual(['bolt']);
    });

    it.each([
      ['Artifact', 'Artifact'],
      ['Battle', 'Battle — Siege'],
      ['Enchantment', 'Enchantment'],
      ['Instant', 'Instant'],
      ['Planeswalker', 'Planeswalker — Jace'],
    ])('flags the sorcery in a %s deck', (_type, typeLine) => {
      const startingDeck = [
        card('shared', { typeLine, amount: 2 }),
        card('rite', { typeLine: 'Sorcery' }),
      ];
      expect(breaking('Umori, the Collector', startingDeck)).toEqual(['rite']);
    });

    it('flags the creature in a Kindred deck of instants and sorceries', () => {
      const startingDeck = [
        card('kindred instant', { typeLine: 'Kindred Instant — Elf' }),
        card('kindred sorcery', { typeLine: 'Kindred Sorcery — Elf' }),
        card('elf', { typeLine: 'Creature — Elf' }),
      ];
      expect(breaking('Umori, the Collector', startingDeck)).toEqual(['elf']);
    });
  });

  describe('Lutri, the Spellchaser', () => {
    it('flags every printing of a nonland card with two copies', () => {
      const startingDeck = [
        card('bolt-a', { oracleId: 'bolt' }),
        card('bolt-b', { oracleId: 'bolt' }),
        card('growth', { amount: 2 }),
        card('bear'),
        card('island', { ...land, amount: 2 }),
      ];
      expect(breaking('Lutri, the Spellchaser', startingDeck)).toEqual([
        'bolt-a',
        'bolt-b',
        'growth',
      ]);
    });
  });
});
