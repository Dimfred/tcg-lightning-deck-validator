# TCG Lightning Deck Validator

Magic: The Gathering deck validation rules, used by the [TCG Lightning](https://tcg-lightning.com) apps.


| Language   | Folder        | Status  |
|------------|---------------|---------|
| TypeScript | `typescript/` | ✅      |
| Kotlin     | `kotlin/`     | planned |
| Swift      | `swift/`      | planned |


## Formats


| Format    | Id          | Rules                                                                                                 |
|-----------|-------------|-------------------------------------------------------------------------------------------------------|
| Pauper    | `pauper`    | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Standard  | `standard`  | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Pioneer   | `pioneer`   | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Modern    | `modern`    | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Legacy    | `legacy`    | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Vintage   | `vintage`   | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies (1 of a restricted card), companion |
| Future    | `future`    | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Historic  | `historic`  | legality, at least 60 mainboard cards, at most 15 sideboard cards (Arena best of one allows 7, not checked), at most 4 copies, companion |
| Alchemy   | `alchemy`   | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Penny Dreadful | `penny` | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Premodern | `premodern` | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies, companion       |
| Old School | `oldschool` | legality, at least 60 mainboard cards, at most 15 sideboard cards, at most 4 copies (1 of a restricted card), companion |
| Commander | `commander` | legality, exactly 100 cards incl. commanders, no sideboard, 1 copy, commander, color identity, companion |
| Pre-DH    | `predh`     | Commander's rules, cards printed up to New Phyrexia (Scryfall's `predh` legality) |
| Pauper Commander | `paupercommander` | legality (commanders: see `legality`), exactly 100 cards incl. commanders, no sideboard, 1 copy, uncommon commander (needs `printedRarities` on the commander section), color identity, companion |
| Brawl     | `brawl`     | Commander's rules with a legendary planeswalker as commander too, a colorless commander allows any number of basic lands of one type (the type most basics have) |
| Standard Brawl | `standardbrawl` | Brawl's rules, exactly 60 cards incl. commanders |
| Oathbreaker | `oathbreaker` | legality, exactly 60 cards incl. oathbreakers and signature spells, no sideboard (a companion counts as a sideboard card), 1 copy, oathbreaker, signature spell, color identity |


Format ids are the [Scryfall legality keys](https://scryfall.com/docs/api/cards) (`legalities.pauper`), so a card's Scryfall `legalities` can be passed through as is.

## Rules


| Rule id          | Severity | Checks                                                                 |
|------------------|----------|------------------------------------------------------------------------|
| `legality`       | error    | every card is `legal` or `restricted` in the format, a missing entry counts as not legal; a Pauper Commander commander that is `not_legal` (Scryfall's answer for uncommon creatures) falls back to its Commander legality, which still bans ante and Conspiracy cards, rejects Un cards and allows the Unfinity sticker / Attraction cards like PDH |
| `mainboard-size` | warning  | below the minimum (an unfinished deck)                                 |
| `mainboard-size` | error    | above the maximum, for formats that have one                           |
| `sideboard-size` | error    | above the maximum, every sideboard card (companion included outside Commander, Pre-DH, Pauper Commander and Brawl) when the format has no sideboard |
| `copy-limit`     | error    | copies per card (`oracleId`), commander, mainboard, sideboard and companion summed |
| `commander`      | warning  | no commander                                                           |
| `commander`      | error    | not a legendary creature (also outside the battlefield, Grist), Vehicle or Spacecraft with power / toughness (front face), a Background next to its chooser or "can be your commander", more than two, two that don't pair |
| `commander`      | error    | Pauper Commander: not a nonland creature, Vehicle or Spacecraft with power / toughness (legendary not needed) or "can be your commander", not printed at uncommon (also its Background), two that don't pair (no Doctor's companion) |
| `commander`      | warning  | Oathbreaker: no oathbreaker, fewer signature spells than oathbreakers |
| `commander`      | error    | Oathbreaker: a card in the commander section that is neither a planeswalker (front face) nor an instant / sorcery, more than two oathbreakers, two without Partner / Partner with, more signature spells than oathbreakers, a signature spell outside every oathbreaker's own color identity, two spells that need the same oathbreaker |
| `color-identity` | error    | a card outside the combined color identity of the commanders (Oathbreaker: of the oathbreakers, signature spells left to the `commander` rule), skipped without a commander |
| `companion`      | error    | more than one companion, a card without Companion in the companion section, a companion banned as companion (Lutri in Commander), a starting deck (commander + mainboard) that breaks the companion condition; warning: several Companion cards in the sideboard without a companion section |

Rulebreaker commanders (Seluma, Maular, The Everforger, Grizzlegom, Valko Indorian, The Unluckiest Planeswalker, Tolabow, Whtz) apply their deck construction exceptions. They are listed by name, a new Rulebreaker needs an entry. Tolabow's extra spell color is taken to be the one most of those spells need. Rulebreakers and the chosen color below apply in Commander and Pre-DH only, an oathbreaker (The Unluckiest Planeswalker) gets none.

Commanders that "choose a color before the game begins" (The Prismatic Piper, Faceless One, Clara Oswald) add one color to the identity, taken to be the one most off-color cards need.

Companion conditions are checked for Gyruda, Jegantha, Kaheera, Keruga, Lurrus, Lutri, Obosh, Umori and Yorion, listed by name. Not checked: Zirda (an activated ability can't be read reliably from the oracle text). For Umori the card type most cards share is taken as the choice.

Commander pairs (read from the oracle text): Partner, Partner—&lt;group&gt; with the same group (e.g. Friends forever), Partner with (both name each other), Choose a Background + a Background, Doctor's companion + a Time Lord Doctor.

Copy limit exceptions:

- basic lands (`Basic` supertype, also snow basics) have no limit
- a card `restricted` in the format (Vintage, Old School) allows one copy
- the card's oracle text wins over the format limit: "A deck can have any number of cards named …" has no limit, "… up to seven cards named …" / "… only one card named …" set their own (one to nine)

Copies and legality are grouped by the Scryfall `oracle_id`, so different printings of the same card count together.

## TypeScript

```ts
import { type Deck, TCGLightningDeckValidator } from 'tcg-lightning-deck-validator';

const deck: Deck = {
  commander: [],
  mainboard: [
    {
      id: 'row-1',
      oracleId: '4457ed35-7c10-48c8-9776-456485fdf070',
      name: 'Lightning Bolt',
      amount: 4,
      typeLine: 'Instant',
      manaValue: 1,
      manaCost: '{R}',
      oracleText: 'Lightning Bolt deals 3 damage to any target.',
      power: null,
      colorIdentity: ['R'],
      legalities: { pauper: 'legal' },
    },
  ],
  sideboard: [],
  companion: [],
};

if (TCGLightningDeckValidator.supports('pauper')) {
  const issues = new TCGLightningDeckValidator('pauper').validate(deck);
  // [{ ruleId: 'mainboard-size', severity: 'warning', message: '4 / 60 cards, needs at least 60', deckCardIds: [] }]
}
```

- `id` is yours: issues about specific cards return those ids in `deckCardIds`, so you can mark the offending rows. Deck wide issues (sizes) have an empty list.
- `supports(format)` narrows any string to a supported `DeckFormat`.
- `power` is the Scryfall string of the front face, `null` when the card has no power / toughness box.
- `colorIdentity` uses the Scryfall letters (`W`, `U`, `B`, `R`, `G`).
- `oracleText` of a multi-face card is the `oracle_text` of its `card_faces` joined by a newline (Scryfall leaves the top level one empty).
- `companion` counts toward the sideboard size, except in Commander, Pre-DH, Pauper Commander and Brawl where it stays outside the game. Copies and legality check it in every format, color identity in every format with a commander (Commander, Pre-DH, Pauper Commander, Brawl, Oathbreaker).
- `companion` may stay empty: then a single Companion card in the sideboard is the companion (one copy, further copies stay sideboard cards). With several Companion cards in the sideboard none is checked (a `companion` warning), which one is the companion is unknown.
- `manaCost` is the Scryfall `mana_cost`, `null` without one.
- `printedRarities` is optional, only Pauper Commander needs it on the commander section cards and throws without it: the `rarity` of every printing whose Scryfall `games` holds `paper` or `mtgo` (Arena printings don't count), `[]` for a digital only card.
- Multi-face cards: split cards (`layout: split`) pass `typeLine` and `manaCost` as Scryfall gives them (`Instant // Sorcery`, `{1}{R} // {1}{U}`), both halves count (CR 709.4). Every other layout (adventure, transform, modal DFC, flip, reversible) passes only its front face's (`card_faces[0]`).
- Reversible cards (`layout: reversible_card`, `Okaun, Eye of Chaos // Okaun, Eye of Chaos`) have an empty top level on Scryfall: pass `oracleId` (`oracle_id`), `name`, `manaValue` (`cmc`), `power` from `card_faces[0]` too, otherwise "Partner with Okaun, Eye of Chaos" doesn't find its pair.
- Leave maybeboard, tokens and meld results out. A meld result (Brisela, Voice of Nightmares) is the combined back face of two cards (CR 713.1) and can't be in a deck: the card's own `all_parts` entry, matched by `name` (`id` points to one printing only), has component `meld_result`. Its front halves (Bruna, Gisela) list the result too, they stay.

## Development

Needs [bun](https://bun.sh) and [pre-commit](https://pre-commit.com/#install).

```sh
make init    # pre-commit hook (format, lint, test on commit) + dependencies of all languages
make format
make lint    # lint + type-check
make test
make test-cov  # coverage, text summary + lcov in coverage/
make test-mutation  # mutation testing, surviving mutants = code no test guards, html in reports/mutation/
make help    # all targets
```

Each language folder has its own `Makefile` with the same targets, the root one runs them for all languages.
