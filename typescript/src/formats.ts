export interface FormatLimits {
  mainboard: { min: number; max?: number };
  sideboard?: { max: number };
  copies: number;
  commander?: 'commander' | 'paupercommander' | 'brawl' | 'oathbreaker';
  bannedAsCompanion?: readonly string[];
}

export const FORMATS = {
  pauper: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  standard: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  pioneer: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  modern: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  legacy: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  vintage: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  future: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  // Arena allows 7 sideboard cards in best of one, decks don't know their match type
  historic: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  alchemy: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  penny: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  premodern: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  oldschool: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  commander: {
    mainboard: { min: 100, max: 100 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'commander',
    bannedAsCompanion: ['Lutri, the Spellchaser'],
  },
  // Commander rules, cards up to New Phyrexia, the pool comes from Scryfall's legality
  predh: {
    mainboard: { min: 100, max: 100 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'commander',
  },
  paupercommander: {
    mainboard: { min: 100, max: 100 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'paupercommander',
  },
  brawl: {
    mainboard: { min: 100, max: 100 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'brawl',
  },
  standardbrawl: {
    mainboard: { min: 60, max: 60 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'brawl',
  },
  oathbreaker: {
    mainboard: { min: 60, max: 60 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'oathbreaker',
  },
} as const satisfies Record<string, FormatLimits>;

export type DeckFormat = keyof typeof FORMATS;
