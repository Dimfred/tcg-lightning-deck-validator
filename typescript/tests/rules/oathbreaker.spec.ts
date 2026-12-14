import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../../src/deck.types';
import { FORMATS, type FormatLimits } from '../../src/formats';
import * as ruleOathbreaker from '../../src/rules/oathbreaker';
import { card, deck } from '../deck.fixtures';

const walker = (name: string, colorIdentity: string[], oracleText: string | null = null) =>
  card(name, { typeLine: 'Legendary Planeswalker — Test', colorIdentity, oracleText });
const spell = (name: string, colorIdentity: string[], typeLine = 'Instant') =>
  card(name, { typeLine, colorIdentity });
const validate = (cards: DeckCard[], limits: FormatLimits = FORMATS.oathbreaker) =>
  ruleOathbreaker.validate(deck([], [], cards), limits);
const messages = (cards: DeckCard[]) => validate(cards).map((issue) => issue.message);

const chandra = walker('Chandra', ['R']);
const bolt = spell('bolt', ['R']);

describe('rules/oathbreaker', () => {
  it('skips formats without an oathbreaker', () => {
    expect(validate([], FORMATS.commander)).toEqual([]);
  });

  it('warns without an oathbreaker', () => {
    expect(validate([bolt])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'warning',
        message: 'No oathbreaker',
      }),
    ]);
  });

  it.each([
    ['an instant', 'Instant'],
    ['a sorcery', 'Sorcery'],
    ['a split card', 'Instant // Sorcery'],
  ])('passes a planeswalker with %s as signature spell', (_, typeLine) => {
    expect(validate([chandra, spell('spell', ['R'], typeLine)])).toEqual([]);
  });

  it.each([
    ['a creature front face (Nissa, Vastwood Seer)', 'Legendary Creature — Elf Scout'],
    ['the errata Vehicle Shorikai, Genesis Engine', 'Legendary Artifact — Vehicle'],
  ])('errors on %s', (_, typeLine) => {
    const leader = card('leader', { typeLine });
    expect(validate([chandra, leader, bolt])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: 'Not an oathbreaker or signature spell: leader',
        deckCardIds: ['leader'],
      }),
    ]);
  });

  it('flags an invalid card next to the missing oathbreaker', () => {
    expect(messages([card('leader', { typeLine: 'Legendary Creature — Elf' })])).toEqual([
      'No oathbreaker',
      'Not an oathbreaker or signature spell: leader',
    ]);
  });

  describe('signature spell', () => {
    it('warns without one', () => {
      expect(validate([chandra])).toEqual([
        expect.objectContaining({
          ruleId: 'commander',
          severity: 'warning',
          message: '0 / 1 signature spells',
          deckCardIds: [],
        }),
      ]);
    });

    it('errors on a second one for a single oathbreaker', () => {
      expect(validate([chandra, bolt, spell('shock', ['R'])])).toEqual([
        expect.objectContaining({
          severity: 'error',
          message: '2 signature spells, allows 1',
          deckCardIds: ['bolt', 'shock'],
        }),
      ]);
    });

    it('counts the amount of a row', () => {
      expect(messages([chandra, { ...bolt, amount: 2 }])).toEqual(['2 signature spells, allows 1']);
    });

    it('errors outside the oathbreaker color identity', () => {
      expect(validate([chandra, spell('counterspell', ['U'])])).toEqual([
        expect.objectContaining({
          severity: 'error',
          message: 'Signature spell outside the oathbreaker color identity: counterspell',
          deckCardIds: ['counterspell'],
        }),
      ]);
    });

    it('passes a colorless spell', () => {
      expect(validate([chandra, spell('blast', [])])).toEqual([]);
    });

    it('flags an off-color spell next to a wrong count', () => {
      expect(messages([chandra, bolt, spell('counterspell', ['U'])])).toEqual([
        '2 signature spells, allows 1',
        'Signature spell outside the oathbreaker color identity: counterspell',
      ]);
    });
  });

  describe('partner', () => {
    const will = walker('Will Kenrith', ['U'], 'Partner with Rowan Kenrith\nTest ability.');
    const rowan = walker('Rowan Kenrith', ['R'], 'Partner with Will Kenrith\nTest ability.');
    const counterspell = spell('counterspell', ['U']);

    it('pairs two that partner with each other, a signature spell each', () => {
      expect(validate([will, rowan, counterspell, bolt])).toEqual([]);
    });

    it('pairs two with partner (Tevesh Szat, Jeska)', () => {
      const tevesh = walker('Tevesh Szat, Doom of Fools', ['B'], 'Partner');
      const jeska = walker('Jeska, Thrice Reborn', ['R'], 'Partner');
      expect(validate([tevesh, jeska, spell('doom', ['B']), bolt])).toEqual([]);
    });

    it('matches the spells to the oathbreakers in any order', () => {
      expect(validate([will, rowan, bolt, counterspell])).toEqual([]);
    });

    it('errors when both spells need the same oathbreaker', () => {
      expect(validate([will, rowan, bolt, spell('shock', ['R'])])).toEqual([
        expect.objectContaining({
          severity: 'error',
          message: 'bolt and shock need the same oathbreaker',
          deckCardIds: ['bolt', 'shock'],
        }),
      ]);
    });

    it('errors on a spell that spans both oathbreakers', () => {
      const charm = spell('charm', ['U', 'R']);
      expect(messages([will, rowan, charm, bolt])).toEqual([
        'Signature spell outside the oathbreaker color identity: charm',
      ]);
    });

    it('warns on one spell for two oathbreakers', () => {
      expect(messages([will, rowan, bolt])).toEqual(['1 / 2 signature spells']);
    });

    it('errors on two oathbreakers without partner', () => {
      expect(
        validate([chandra, walker('Jace', ['U']), bolt, spell('counterspell', ['U'])]),
      ).toEqual([
        expect.objectContaining({
          severity: 'error',
          message: "Chandra and Jace can't be oathbreakers together",
          deckCardIds: ['Chandra', 'Jace'],
        }),
      ]);
    });

    it('flags an off-color signature spell next to more than two oathbreakers', () => {
      const leaders = [will, rowan, walker('Jace', ['U'])];
      expect(messages([...leaders, spell('growth', ['G'])])).toEqual([
        '3 oathbreakers, allows at most 2',
        'Signature spell outside the oathbreaker color identity: growth',
      ]);
    });

    it('errors on more than two oathbreakers, no signature spell count', () => {
      const leaders = [will, rowan, walker('Jace', ['U'])];
      expect(validate([...leaders, bolt])).toEqual([
        expect.objectContaining({
          message: '3 oathbreakers, allows at most 2',
          deckCardIds: ['Will Kenrith', 'Rowan Kenrith', 'Jace'],
        }),
      ]);
    });
  });
});
