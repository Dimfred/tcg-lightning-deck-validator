import { describe, expect, it } from 'bun:test';
import { Rules } from '../src/rules';
import { card, deck } from './deck.fixtures';

const legal = { legalities: { pauper: 'legal' } } as const;
const SIXTY_CARD_FORMATS = [
  'standard',
  'pioneer',
  'modern',
  'legacy',
  'vintage',
  'future',
  'historic',
  'alchemy',
  'penny',
  'premodern',
  'oldschool',
] as const;

describe('Rules.validate', () => {
  it('groups printings across mainboard and sideboard before counting copies', () => {
    const mainboard = [card('bolt', { ...legal, id: 'bolt-a', amount: 60 })];
    const sideboard = [card('bolt', { ...legal, id: 'bolt-b', amount: 2 })];
    expect(new Rules(deck(mainboard, sideboard)).validate('pauper')).toEqual([
      expect.objectContaining({
        ruleId: 'copy-limit',
        message: '62 / 4 copies of bolt',
        deckCardIds: ['bolt-a', 'bolt-b'],
      }),
    ]);
  });

  it('groups printings by oracle id, not by name', () => {
    const vents = { ...legal, oracleId: 'vents', typeLine: 'Land' };
    const mainboard = [
      card('Steam Vents', { ...vents, id: 'vents-a', amount: 3 }),
      card('Steam Vents (other printing)', { ...vents, id: 'vents-b', amount: 2 }),
      card('mountain', { ...legal, typeLine: 'Basic Land — Mountain', amount: 55 }),
    ];
    expect(new Rules(deck(mainboard)).validate('pauper')).toEqual([
      expect.objectContaining({
        ruleId: 'copy-limit',
        message: '5 / 4 copies of Steam Vents',
        deckCardIds: ['vents-a', 'vents-b'],
      }),
    ]);
  });

  it('groups the commander section with the deck', () => {
    const commander = [card('bolt', { ...legal, id: 'bolt-a' })];
    const mainboard = [card('bolt', { ...legal, id: 'bolt-b', amount: 59 })];
    expect(new Rules(deck(mainboard, [], commander)).validate('pauper')).toEqual([
      expect.objectContaining({ ruleId: 'copy-limit', deckCardIds: ['bolt-a', 'bolt-b'] }),
    ]);
  });

  it('groups the companion section with the deck', () => {
    const mainboard = [card('lurrus', { ...legal, id: 'lurrus-a', amount: 60 })];
    const companion = [
      card('lurrus', { ...legal, id: 'lurrus-b', oracleText: 'Companion — Test condition.' }),
    ];
    expect(new Rules(deck(mainboard, [], [], companion)).validate('pauper')).toEqual([
      expect.objectContaining({ ruleId: 'copy-limit', deckCardIds: ['lurrus-a', 'lurrus-b'] }),
    ]);
  });

  it('reports one legality issue per name with every printing', () => {
    const banned = { legalities: { pauper: 'banned' } } as const;
    const mainboard = [
      card('probe', { ...banned, id: 'probe-a' }),
      card('mountain', { ...legal, typeLine: 'Basic Land — Mountain', amount: 59 }),
    ];
    const sideboard = [card('probe', { ...banned, id: 'probe-b' })];
    expect(new Rules(deck(mainboard, sideboard)).validate('pauper')).toEqual([
      expect.objectContaining({ ruleId: 'legality', deckCardIds: ['probe-a', 'probe-b'] }),
    ]);
  });

  // Old School legality differs per printing (Lightning Bolt: legal in LEB, not in M10)
  it.each([
    ['legal printing first', ['bolt-leb', 'bolt-m10']],
    ['illegal printing first', ['bolt-m10', 'bolt-leb']],
  ])('marks only the illegal printing of a card, %s', (_, order) => {
    const printings = {
      'bolt-leb': card('bolt', { id: 'bolt-leb', legalities: { oldschool: 'legal' } }),
      'bolt-m10': card('bolt', { id: 'bolt-m10', legalities: { oldschool: 'not_legal' } }),
    };
    const mainboard = order.map((id) => printings[id as keyof typeof printings]);
    const issues = new Rules(deck(mainboard)).validate('oldschool');
    expect(issues.filter((issue) => issue.ruleId === 'legality')).toEqual([
      expect.objectContaining({ message: 'Not legal: bolt', deckCardIds: ['bolt-m10'] }),
    ]);
  });

  it('limits a restricted card to one copy when its first printing is not legal', () => {
    const mainboard = [
      card('lotus', { id: 'lotus-reprint', legalities: { oldschool: 'not_legal' } }),
      card('lotus', { id: 'lotus-lea', legalities: { oldschool: 'restricted' } }),
    ];
    const issues = new Rules(deck(mainboard)).validate('oldschool');
    expect(issues.filter((issue) => issue.ruleId === 'copy-limit')).toEqual([
      expect.objectContaining({ message: '2 / 1 copies of lotus' }),
    ]);
  });

  it('runs every commander rule with the commander format limits', () => {
    const commanderLegal = { legalities: { commander: 'legal' } } as const;
    const legend = {
      ...commanderLegal,
      typeLine: 'Legendary Creature — Human',
      colorIdentity: ['W'],
    };
    const commander = [card('leader', legend), card('buddy', legend)];
    const mainboard = [
      card('Sol Ring', { ...commanderLegal, typeLine: 'Artifact', amount: 2 }),
      card('bolt', { ...commanderLegal, typeLine: 'Instant', colorIdentity: ['R'] }),
      card('plains', { ...commanderLegal, typeLine: 'Basic Land — Plains', amount: 96 }),
    ];
    const sideboard = [card('extra', commanderLegal)];
    const lutri = card('Lutri, the Spellchaser', {
      ...commanderLegal,
      oracleText: 'Companion — Each nonland card in your starting deck has a different name.',
    });
    const issues = new Rules(deck(mainboard, sideboard, commander, [lutri])).validate('commander');
    expect(issues.map((issue) => issue.message)).toEqual([
      '101 / 100 cards, allows at most 100',
      '1 sideboard card, the format has no sideboard',
      '2 / 1 copies of Sol Ring',
      "leader and buddy can't be commanders together",
      'Outside the commander color identity: bolt',
      'Banned as companion: Lutri, the Spellchaser',
      '2 cards break the companion condition of Lutri, the Spellchaser',
    ]);
  });

  it('runs predh with the commander rules and its own legality key', () => {
    const predhLegal = { legalities: { predh: 'legal' } } as const;
    const commander = [
      card('leader', {
        // only PDH lets a not legal commander fall back to its Commander legality
        legalities: { predh: 'not_legal', commander: 'legal' },
        typeLine: 'Legendary Creature — Human',
        colorIdentity: ['W'],
      }),
    ];
    const mainboard = [
      card('Sol Ring', { legalities: { commander: 'legal' }, typeLine: 'Artifact' }),
      card('bolt', { ...predhLegal, typeLine: 'Instant', colorIdentity: ['R'] }),
      card('plains', { ...predhLegal, typeLine: 'Basic Land — Plains', amount: 97 }),
    ];
    const issues = new Rules(deck(mainboard, [card('extra', predhLegal)], commander)).validate(
      'predh',
    );
    expect(issues.map((issue) => issue.message)).toEqual([
      'Not legal: leader',
      'Not legal: Sol Ring',
      '1 sideboard card, the format has no sideboard',
      'Outside the commander color identity: bolt',
    ]);
  });

  it.each([
    ['brawl', 100],
    ['standardbrawl', 60],
  ] as const)('runs %s with a planeswalker commander and %i cards', (format, size) => {
    const legal = { legalities: { [format]: 'legal' as const } };
    const commander = [
      card('walker', { ...legal, typeLine: 'Legendary Planeswalker — Test', colorIdentity: ['W'] }),
    ];
    const mainboard = [
      card('Sol Ring', { legalities: { commander: 'legal' }, typeLine: 'Artifact' }),
      card('bolt', { ...legal, typeLine: 'Instant', colorIdentity: ['R'], amount: 2 }),
      card('plains', { ...legal, typeLine: 'Basic Land — Plains', amount: size - 3 }),
    ];
    const issues = new Rules(deck(mainboard, [card('extra', legal)], commander)).validate(format);
    expect(issues.map((issue) => issue.message)).toEqual([
      'Not legal: Sol Ring',
      `${size + 1} / ${size} cards, allows at most ${size}`,
      '1 sideboard card, the format has no sideboard',
      '2 / 1 copies of bolt',
      'Outside the commander color identity: bolt',
    ]);
  });

  it('runs paupercommander, the uncommon commander only needs to be legal in Commander', () => {
    const pdhLegal = { legalities: { paupercommander: 'legal' } } as const;
    const commander = [
      card('leader', {
        legalities: { paupercommander: 'not_legal', commander: 'legal' },
        printedRarities: ['uncommon'],
        colorIdentity: ['W'],
      }),
    ];
    const mainboard = [
      card('Rhystic Study', { legalities: { paupercommander: 'banned' }, colorIdentity: ['U'] }),
      card('uncommon', { legalities: { paupercommander: 'not_legal', commander: 'legal' } }),
      card('bolt', { ...pdhLegal, amount: 2 }),
      card('plains', { ...pdhLegal, typeLine: 'Basic Land — Plains', amount: 97 }),
    ];
    const sideboard = [card('extra', pdhLegal)];
    const zirda = card('Zirda', {
      legalities: { paupercommander: 'not_legal', commander: 'legal' },
      oracleText: 'Companion — Each permanent card in your starting deck has an activated ability.',
    });
    const issues = new Rules(deck(mainboard, sideboard, commander, [zirda])).validate(
      'paupercommander',
    );
    expect(issues.map((issue) => issue.message)).toEqual([
      'Banned: Rhystic Study',
      'Not legal: uncommon',
      'Not legal: Zirda',
      '102 / 100 cards, allows at most 100',
      '1 sideboard card, the format has no sideboard',
      '2 / 1 copies of bolt',
      'Outside the commander color identity: Rhystic Study',
    ]);
  });

  it('flags a paupercommander commander banned in the format', () => {
    const commander = [
      card('leader', {
        legalities: { paupercommander: 'banned', commander: 'legal' },
        printedRarities: ['uncommon'],
      }),
    ];
    const plains = card('plains', {
      legalities: { paupercommander: 'legal' },
      typeLine: 'Basic Land — Plains',
      amount: 99,
    });
    const issues = new Rules(deck([plains], [], commander)).validate('paupercommander');
    expect(issues.map((issue) => issue.message)).toEqual(['Banned: leader']);
  });

  it('runs oathbreaker, the identity from the oathbreaker only, the signature spell checked once', () => {
    const oathbreakerLegal = { legalities: { oathbreaker: 'legal' } } as const;
    const commander = [
      card('Chandra', {
        ...oathbreakerLegal,
        typeLine: 'Legendary Planeswalker — Chandra',
        colorIdentity: ['R'],
      }),
      card('counterspell', { ...oathbreakerLegal, typeLine: 'Instant', colorIdentity: ['U'] }),
    ];
    const mainboard = [
      card('Sol Ring', { ...oathbreakerLegal, typeLine: 'Artifact', amount: 2 }),
      card('bolt', { ...oathbreakerLegal, typeLine: 'Instant', colorIdentity: ['R'] }),
      card('brainstorm', { ...oathbreakerLegal, typeLine: 'Instant', colorIdentity: ['U'] }),
      card('mountain', { ...oathbreakerLegal, typeLine: 'Basic Land — Mountain', amount: 55 }),
    ];
    const issues = new Rules(deck(mainboard, [], commander)).validate('oathbreaker');
    expect(issues.map((issue) => issue.message)).toEqual([
      '61 / 60 cards, allows at most 60',
      '2 / 1 copies of Sol Ring',
      'Signature spell outside the oathbreaker color identity: counterspell',
      'Outside the oathbreaker color identity: brainstorm',
    ]);
  });

  it.each(SIXTY_CARD_FORMATS)(
    'runs %s with its own legality key and limits, no mainboard maximum',
    (format) => {
      const formatLegal = { legalities: { [format]: 'legal' as const } };
      const mainboard = [
        card('bolt', { legalities: { pauper: 'legal' } }),
        card('cut', { ...formatLegal, amount: 5 }),
        card('mountain', { ...formatLegal, typeLine: 'Basic Land — Mountain', amount: 60 }),
      ];
      const sideboard = [card('mountain', { ...formatLegal, id: 'side-mountain', amount: 16 })];
      const issues = new Rules(deck(mainboard, sideboard)).validate(format);
      expect(issues.map((issue) => issue.message)).toEqual([
        'Not legal: bolt',
        '16 / 15 sideboard cards, allows at most 15',
        '5 / 4 copies of cut',
      ]);
    },
  );

  it.each(SIXTY_CARD_FORMATS)(
    'warns below 60 mainboard cards in %s and has no maximum',
    (format) => {
      const mountains = (amount: number) => [
        card('mountain', { legalities: { [format]: 'legal' }, typeLine: 'Basic Land', amount }),
      ];
      expect(new Rules(deck(mountains(59))).validate(format)).toEqual([
        expect.objectContaining({ message: '59 / 60 cards, needs at least 60' }),
      ]);
      expect(new Rules(deck(mountains(200))).validate(format)).toEqual([]);
    },
  );

  it.each(['vintage', 'oldschool'] as const)(
    'counts a %s restricted card across mainboard and sideboard',
    (format) => {
      const formatLegal = { legalities: { [format]: 'legal' as const } };
      const restricted = { legalities: { [format]: 'restricted' as const } };
      const mainboard = [
        card('Sol Ring', { ...restricted, id: 'ring-a' }),
        card('mountain', { ...formatLegal, typeLine: 'Basic Land — Mountain', amount: 59 }),
      ];
      const sideboard = [card('Sol Ring', { ...restricted, id: 'ring-b' })];
      expect(new Rules(deck(mainboard, sideboard)).validate(format)).toEqual([
        expect.objectContaining({
          message: '2 / 1 copies of Sol Ring',
          deckCardIds: ['ring-a', 'ring-b'],
        }),
      ]);
    },
  );

  it('reads the restriction of the validated format (Monastery Mentor, restricted only in vintage)', () => {
    const legalities = { modern: 'legal', vintage: 'restricted' } as const;
    const mainboard = [
      card('Monastery Mentor', { legalities, amount: 4 }),
      card('mountain', { legalities, typeLine: 'Basic Land — Mountain', amount: 56 }),
    ];
    expect(new Rules(deck(mainboard)).validate('modern')).toEqual([]);
  });

  it('runs legality, size, then copies', () => {
    const banned = { legalities: { pauper: 'banned' } } as const;
    const result = new Rules(deck([card('probe', { ...banned, amount: 5 })])).validate('pauper');
    expect(result.map((issue) => issue.ruleId)).toEqual([
      'legality',
      'mainboard-size',
      'copy-limit',
    ]);
  });
});

describe('Rules.validate, a companion in the sideboard', () => {
  const commanderLegal = { legalities: { commander: 'legal', pauper: 'legal' } } as const;
  const gyruda = (overrides = {}) =>
    card('Gyruda, Doom of Depths', {
      ...commanderLegal,
      oracleText: 'Companion — Your starting deck contains only cards with even mana values.',
      ...overrides,
    });
  const lurrus = card('Lurrus of the Dream-Den', {
    ...commanderLegal,
    oracleText: 'Companion — Each permanent card in your starting deck has mana value 2 or less.',
  });
  const sixty = [
    card('plains', { ...commanderLegal, typeLine: 'Basic Land — Plains', amount: 59 }),
    card('odd', { ...commanderLegal, manaValue: 1 }),
  ];
  const messages = (issues: { message: string }[]) => issues.map((issue) => issue.message);

  it('checks the companion condition of a Companion card in the sideboard', () => {
    const issues = new Rules(deck(sixty, [gyruda()])).validate('pauper');
    expect(messages(issues)).toEqual([
      '1 card breaks the companion condition of Gyruda, Doom of Depths',
    ]);
  });

  it('still counts it toward the sideboard size', () => {
    const sideboard = [card('extra', { ...commanderLegal, amount: 15 }), gyruda()];
    const issues = new Rules(deck(sixty, sideboard)).validate('pauper');
    expect(messages(issues)).toContain('16 / 15 sideboard cards, allows at most 15');
  });

  it('keeps it outside the game in Commander, not a sideboard card', () => {
    const commander = [
      card('leader', { ...commanderLegal, typeLine: 'Legendary Creature — Human' }),
    ];
    const mainboard = [
      card('filler', { ...commanderLegal, typeLine: 'Basic Land — Plains', amount: 99 }),
    ];
    const issues = new Rules(deck(mainboard, [gyruda()], commander)).validate('commander');
    expect(issues).toEqual([]);
  });

  it('warns about several Companion cards and checks none, which one is the companion is unknown', () => {
    const issues = new Rules(deck(sixty, [gyruda(), lurrus])).validate('pauper');
    expect(issues).toEqual([
      expect.objectContaining({
        ruleId: 'companion',
        severity: 'warning',
        message: '2 Companion cards in the sideboard, the companion condition is not checked',
        deckCardIds: ['Gyruda, Doom of Depths', 'Lurrus of the Dream-Den'],
      }),
    ]);
  });

  it('counts two printings of one Companion card once in the warning', () => {
    const sideboard = [gyruda(), gyruda({ id: 'other printing' }), lurrus];
    const issues = new Rules(deck(sixty, sideboard)).validate('pauper');
    expect(issues).toEqual([
      expect.objectContaining({
        message: '2 Companion cards in the sideboard, the companion condition is not checked',
        deckCardIds: ['Gyruda, Doom of Depths', 'other printing', 'Lurrus of the Dream-Den'],
      }),
    ]);
  });

  it('takes one copy as the companion, the others stay in the sideboard', () => {
    const issues = new Rules(deck(sixty, [gyruda({ amount: 2 })])).validate('pauper');
    expect(messages(issues)).toEqual([
      '1 card breaks the companion condition of Gyruda, Doom of Depths',
    ]);
  });

  it('takes two printings of one Companion card as one companion', () => {
    const printings = [gyruda(), gyruda({ id: 'other printing' })];
    const issues = new Rules(deck(sixty, printings)).validate('pauper');
    expect(messages(issues)).toEqual([
      '1 card breaks the companion condition of Gyruda, Doom of Depths',
    ]);
  });

  it('counts the other copies as sideboard cards in Commander', () => {
    const commander = [
      card('leader', { ...commanderLegal, typeLine: 'Legendary Creature — Human' }),
    ];
    const mainboard = [
      card('plains', { ...commanderLegal, typeLine: 'Basic Land — Plains', amount: 99 }),
    ];
    const issues = new Rules(deck(mainboard, [gyruda({ amount: 2 })], commander)).validate(
      'commander',
    );
    expect(messages(issues)).toEqual([
      '1 sideboard card, the format has no sideboard',
      '2 / 1 copies of Gyruda, Doom of Depths',
    ]);
    expect(issues[1].deckCardIds).toEqual(['Gyruda, Doom of Depths']);
  });

  it('lists a split row once in the no sideboard issue of Oathbreaker', () => {
    const issues = new Rules(deck([], [gyruda({ amount: 2 })])).validate('oathbreaker');
    const noSideboard = issues.find((issue) => issue.ruleId === 'sideboard-size');
    expect(noSideboard?.deckCardIds).toEqual(['Gyruda, Doom of Depths']);
  });

  it('keeps it a sideboard card when the companion section is given', () => {
    const companion = [gyruda({ id: 'other', oracleId: 'other', name: 'Other' })];
    const issues = new Rules(deck(sixty, [gyruda()], [], companion)).validate('pauper');
    expect(issues).toEqual([]);
  });

  it('does not warn about several Companion cards in the sideboard when the companion section is given', () => {
    const companion = [gyruda({ id: 'other', oracleId: 'other', name: 'Other' })];
    const sideboard = [gyruda(), lurrus];
    const issues = new Rules(deck(sixty, sideboard, [], companion)).validate('pauper');
    expect(issues).toEqual([]);
  });
});
