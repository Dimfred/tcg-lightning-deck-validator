import { describe, expect, it } from 'bun:test';
import type { DeckCard } from '../../src/deck.types';
import type { FormatLimits } from '../../src/formats';
import * as ruleCommander from '../../src/rules/commander';
import { card, deck } from '../deck.fixtures';

const limits: FormatLimits = {
  mainboard: { min: 100, max: 100 },
  copies: 1,
  commander: 'commander',
};
const legend = (name: string, overrides: Partial<DeckCard> = {}) =>
  card(name, { typeLine: 'Legendary Creature — Test', ...overrides });
const validate = (commanders: DeckCard[], formatLimits = limits) =>
  ruleCommander.validate(deck([], [], commanders), formatLimits);

describe('rules/commander', () => {
  it('skips formats without a commander', () => {
    expect(validate([], { mainboard: { min: 60 }, copies: 4 })).toEqual([]);
  });

  it('warns without a commander', () => {
    expect(validate([])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'warning',
        message: 'No commander',
      }),
    ]);
  });

  it.each([
    ['a legendary creature', legend('leader')],
    [
      '"can be your commander"',
      card('leader', {
        typeLine: 'Legendary Planeswalker — Test',
        oracleText: 'leader can be your commander.',
      }),
    ],
    ['a legendary Vehicle', card('leader', { typeLine: 'Legendary Artifact — Vehicle' })],
    [
      'a legendary Spacecraft with power / toughness',
      card('leader', { typeLine: 'Legendary Artifact — Spacecraft', power: '4' }),
    ],
    [
      'a legendary creature card outside the battlefield (Grist)',
      card('Grist, the Hunger Tide', {
        typeLine: 'Legendary Planeswalker — Grist',
        oracleText:
          "As long as Grist isn't on the battlefield, it's a 1/1 Insect creature in addition to its other types.",
      }),
    ],
  ])('passes %s', (_, commander) => {
    expect(validate([commander])).toEqual([]);
  });

  it.each([
    ['a non-legendary creature', { typeLine: 'Creature — Test' }],
    ['a legendary non-creature', { typeLine: 'Legendary Artifact' }],
    [
      'a planeswalker without "can be your commander"',
      { typeLine: 'Legendary Planeswalker — Test' },
    ],
    ['a non-legendary Vehicle', { typeLine: 'Artifact — Vehicle' }],
    [
      'a legendary Spacecraft without power / toughness',
      { typeLine: 'Legendary Artifact — Spacecraft' },
    ],
    [
      "a legendary non-creature naming the commander's color identity",
      {
        typeLine: 'Legendary Artifact',
        oracleText: "{T}: Add one mana of any color in your commander's color identity.",
      },
    ],
  ])('errors on %s', (_, overrides) => {
    expect(validate([card('leader', overrides)])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: 'Not a valid commander: leader',
        deckCardIds: ['leader'],
      }),
    ]);
  });

  it('errors on more than two commanders', () => {
    const commanders = [legend('a'), legend('b'), legend('c')];
    expect(validate(commanders)).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: '3 commanders, allows at most 2',
        deckCardIds: ['a', 'b', 'c'],
      }),
    ]);
  });

  it('errors on two commanders that are no pair', () => {
    expect(validate([legend('a'), legend('b')])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: "a and b can't be commanders together",
        deckCardIds: ['a', 'b'],
      }),
    ]);
  });

  describe('partner', () => {
    const PARTNER = 'Partner (You can have two commanders if both have partner.)';
    const FATHER_AND_SON =
      'Partner—Father & son (You can have two commanders if both have this ability.)';
    const FRIENDS_FOREVER =
      'Partner—Friends forever (You can have two commanders if both have this ability.)';
    const partner = (name: string, line: string) =>
      legend(name, { oracleText: `Test ability.\n${line}` });

    it.each([
      ['partner', PARTNER],
      ['partner—father & son', FATHER_AND_SON],
      ['partner—friends forever', FRIENDS_FOREVER],
      ['partner without reminder text', 'Partner'],
      ['partner—character select without reminder text', 'Partner—Character select'],
    ])('pairs two with %s', (_, line) => {
      expect(validate([partner('a', line), partner('b', line)])).toEqual([]);
    });

    it.each([
      ['partner and no partner', PARTNER, 'Test ability.'],
      ['partner and partner—friends forever', PARTNER, FRIENDS_FOREVER],
      ['two different partner— groups', FATHER_AND_SON, FRIENDS_FOREVER],
    ])('rejects %s', (_, first, second) => {
      expect(validate([partner('a', first), partner('b', second)])).toHaveLength(1);
    });
  });

  describe('partner with', () => {
    const PIR = 'Pir, Imaginative Rascal';
    const TOOTHY = 'Toothy, Imaginary Friend';
    const partnerWith = (name: string, other: string) =>
      legend(name, {
        oracleText: `Partner with ${other} (When this creature enters, target player may put ${other} into their hand from their library, then shuffle.)\nTest ability.`,
      });

    it('pairs two that name each other', () => {
      expect(validate([partnerWith(PIR, TOOTHY), partnerWith(TOOTHY, PIR)])).toEqual([]);
    });

    it('pairs two without reminder text (Rory Williams, Amy Pond)', () => {
      const rory = legend('Rory Williams', { oracleText: 'Partner with Amy Pond\nFirst strike' });
      const amy = legend('Amy Pond', { oracleText: 'Partner with Rory Williams\nTest ability.' });
      expect(validate([rory, amy])).toEqual([]);
    });

    it('rejects a partner with that names someone else', () => {
      const other = partnerWith('Test Friend', 'Someone Else');
      expect(validate([partnerWith(PIR, TOOTHY), other])).toHaveLength(1);
    });

    it('rejects a partner with whose partner has no text', () => {
      expect(validate([partnerWith(PIR, TOOTHY), legend(TOOTHY)])).toHaveLength(1);
    });

    it('rejects a partner with paired with a plain partner', () => {
      const plain = legend(TOOTHY, {
        oracleText: 'Partner (You can have two commanders if both have partner.)',
      });
      expect(validate([partnerWith(PIR, TOOTHY), plain])).toHaveLength(1);
    });
  });

  describe('background', () => {
    const chooser = legend('Wilson, Refined Grizzly', {
      oracleText:
        "This spell can't be countered.\nChoose a Background (You can have a Background as a second commander.)",
    });
    const background = card('Candlekeep Sage', {
      typeLine: 'Legendary Enchantment — Background',
      oracleText:
        'Commander creatures you own have "When this creature enters or leaves the battlefield, draw a card."',
    });

    it('pairs a Choose a Background commander with a Background', () => {
      expect(validate([chooser, background])).toEqual([]);
    });

    it('pairs the Background added before its commander', () => {
      expect(validate([background, chooser])).toEqual([]);
    });

    it('rejects a legendary enchantment that is no Background (Anikthea)', () => {
      const demigod = card('Anikthea, Hand of Erebos', {
        typeLine: 'Legendary Enchantment Creature — Demigod',
      });
      expect(validate([chooser, demigod])).toHaveLength(1);
    });

    it('pairs a Choose a Background line without reminder text', () => {
      const bare = legend('leader', { oracleText: 'Choose a Background\nTest ability.' });
      expect(validate([bare, background])).toEqual([]);
    });

    it('rejects a Background alone', () => {
      expect(validate([background])).toEqual([
        expect.objectContaining({ message: 'Not a valid commander: Candlekeep Sage' }),
      ]);
    });

    it('rejects a Background next to a commander without Choose a Background', () => {
      expect(validate([legend('leader'), background]).map((issue) => issue.message)).toEqual([
        'Not a valid commander: Candlekeep Sage',
        "leader and Candlekeep Sage can't be commanders together",
      ]);
    });

    it('rejects two Choose a Background commanders', () => {
      expect(validate([chooser, { ...chooser, id: 'other', name: 'Other' }])).toHaveLength(1);
    });
  });

  describe("doctor's companion", () => {
    const companion = legend('Rose Tyler', {
      typeLine: 'Legendary Creature — Human',
      oracleText:
        "Test ability.\nDoctor's companion (You can have two commanders if the other is the Doctor.)",
    });
    const timeLord = (name: string, subtypes: string) =>
      legend(name, { typeLine: `Legendary Creature — ${subtypes}` });

    it('pairs a companion with a Time Lord Doctor', () => {
      expect(validate([companion, timeLord('The Tenth Doctor', 'Time Lord Doctor')])).toEqual([]);
    });

    it('pairs the Doctor added before the companion', () => {
      expect(validate([timeLord('The Tenth Doctor', 'Time Lord Doctor'), companion])).toEqual([]);
    });

    it("pairs a Doctor's companion line without reminder text", () => {
      const bare = legend('Rose Tyler', { oracleText: "Doctor's companion\nTest ability." });
      expect(validate([bare, timeLord('The Tenth Doctor', 'Time Lord Doctor')])).toEqual([]);
    });

    it.each([
      ['a Time Lord without Doctor', 'Time Lord Rogue'],
      ['a Doctor that is no Time Lord', 'Human Doctor'],
      ['a Time Lord Doctor with another creature type', 'Time Lord Doctor Rogue'],
    ])('rejects a companion with %s', (_, subtypes) => {
      expect(validate([companion, timeLord('other', subtypes)])).toHaveLength(1);
    });

    it('rejects two companions', () => {
      expect(validate([companion, { ...companion, id: 'other', name: 'Other' }])).toHaveLength(1);
    });
  });

  it.each([
    ['Partner', 'Your other commander has Partner', legend('b', { oracleText: 'Partner' })],
    [
      'Partner with',
      'Your commander has Partner with b',
      legend('b', { oracleText: 'Partner with a' }),
    ],
    [
      'Choose a Background',
      'Each player may Choose a Background',
      card('b', { typeLine: 'Legendary Enchantment — Background' }),
    ],
    [
      "Doctor's companion",
      "Your other commander has Doctor's companion",
      legend('b', { typeLine: 'Legendary Creature — Time Lord Doctor' }),
    ],
  ])('pairs on a %s line only at the start of a line', (_, oracleText, second) => {
    const messages = validate([legend('a', { oracleText }), second]).map((issue) => issue.message);
    expect(messages).toContain("a and b can't be commanders together");
  });

  it('counts the amount of a commander row', () => {
    expect(validate([legend('a', { amount: 2 })])).toEqual([
      expect.objectContaining({ message: "a and a can't be commanders together" }),
    ]);
  });
});

describe('rules/commander pauper commander', () => {
  const pauperLimits: FormatLimits = { ...limits, commander: 'paupercommander' };
  const uncommon = (name: string, overrides: Partial<DeckCard> = {}) =>
    card(name, { printedRarities: ['common', 'uncommon'], ...overrides });
  const validatePauper = (commanders: DeckCard[]) => validate(commanders, pauperLimits);

  it('throws when a commander has no printedRarities', () => {
    expect(() => validatePauper([uncommon('a'), card('b')])).toThrow(
      'Pauper Commander needs printedRarities on b',
    );
  });

  it('warns without a commander', () => {
    expect(validatePauper([])).toEqual([expect.objectContaining({ message: 'No commander' })]);
  });

  it.each([
    ['a nonlegendary creature', uncommon('leader')],
    ['a legendary creature', uncommon('leader', { typeLine: 'Legendary Creature — Test' })],
    ['a Vehicle', uncommon('leader', { typeLine: 'Artifact — Vehicle' })],
    [
      'a Spacecraft with power',
      uncommon('leader', { typeLine: 'Artifact — Spacecraft', power: '3' }),
    ],
    [
      '"can be your commander" card (PDH CR 906.3a)',
      uncommon('leader', { typeLine: 'Sorcery', oracleText: 'leader can be your commander.' }),
    ],
  ])('accepts an uncommon %s', (_, commander) => {
    expect(validatePauper([commander])).toEqual([]);
  });

  it.each([
    ['a creature printed common', {}, ['common']],
    ['a creature printed digital only', {}, []],
    [
      'a rare "can be your commander" planeswalker (Teferi, Temporal Archmage)',
      { typeLine: 'Legendary Planeswalker — Teferi', oracleText: 'leader can be your commander.' },
      ['rare'],
    ],
  ])('rejects %s', (_, overrides, printedRarities) => {
    expect(validatePauper([card('leader', { ...overrides, printedRarities })])).toEqual([
      expect.objectContaining({
        ruleId: 'commander',
        severity: 'error',
        message: 'Not printed at uncommon: leader',
        deckCardIds: ['leader'],
      }),
    ]);
  });

  it.each([
    [
      'a land creature (Dryad Arbor)',
      uncommon('leader', { typeLine: 'Land Creature — Forest Dryad' }),
    ],
    ['a Spacecraft without power', uncommon('leader', { typeLine: 'Artifact — Spacecraft' })],
    [
      'a creature only outside the battlefield (Grist)',
      uncommon('leader', {
        typeLine: 'Legendary Planeswalker — Grist',
        oracleText: "As long as leader isn't on the battlefield, it's a 1/1 Insect creature",
      }),
    ],
  ])('rejects %s', (_, commander) => {
    expect(validatePauper([commander])).toEqual([
      expect.objectContaining({ message: 'Not a valid commander: leader' }),
    ]);
  });

  it.each([
    ['partners', 'Partner', 'Partner'],
    ['partner with', 'Partner with b', 'Partner with a'],
  ])('pairs %s', (_, first, second) => {
    const partners = [uncommon('a', { oracleText: first }), uncommon('b', { oracleText: second })];
    expect(validatePauper(partners)).toEqual([]);
  });

  describe('background', () => {
    const chooser = uncommon('leader', { oracleText: 'Choose a Background' });
    const background = (printedRarities: string[]) =>
      card('Folk Hero', { typeLine: 'Legendary Enchantment — Background', printedRarities });

    it('pairs an uncommon Background', () => {
      expect(validatePauper([chooser, background(['uncommon'])])).toEqual([]);
    });

    it('rejects a common Background', () => {
      expect(validatePauper([chooser, background(['common'])])).toEqual([
        expect.objectContaining({ message: 'Not printed at uncommon: Folk Hero' }),
      ]);
    });

    it('rejects a common chooser next to its uncommon Background', () => {
      const common = { ...chooser, printedRarities: ['common'] };
      expect(validatePauper([common, background(['uncommon'])])).toEqual([
        expect.objectContaining({ message: 'Not printed at uncommon: leader' }),
      ]);
    });
  });

  it("rejects a Doctor's companion pair, PDH doesn't know it", () => {
    const companion = uncommon('Rose Tyler', { oracleText: "Doctor's companion" });
    const doctor = uncommon('The Doctor', { typeLine: 'Legendary Creature — Time Lord Doctor' });
    expect(validatePauper([companion, doctor])).toEqual([
      expect.objectContaining({
        message: "Rose Tyler and The Doctor can't be commanders together",
      }),
    ]);
  });
});

describe('rules/commander brawl', () => {
  const brawlLimits: FormatLimits = { ...limits, commander: 'brawl' };
  const validateBrawl = (commanders: DeckCard[]) => validate(commanders, brawlLimits);

  it('warns without a commander', () => {
    expect(validateBrawl([])).toEqual([expect.objectContaining({ message: 'No commander' })]);
  });

  it.each([
    ['a legendary creature', legend('leader')],
    [
      'a planeswalker (magic.wizards.com/en/formats/brawl)',
      card('leader', { typeLine: 'Legendary Planeswalker — Test' }),
    ],
  ])('accepts %s', (_, commander) => {
    expect(validateBrawl([commander])).toEqual([]);
  });

  it('rejects a non-legendary creature', () => {
    expect(validateBrawl([card('leader')])).toEqual([
      expect.objectContaining({ message: 'Not a valid commander: leader' }),
    ]);
  });

  it('accepts a partner pair', () => {
    const partners = [
      legend('a', { oracleText: 'Partner' }),
      legend('b', { oracleText: 'Partner' }),
    ];
    expect(validateBrawl(partners)).toEqual([]);
  });
});
