export interface FormatLimits {
  mainboard: { min: number; max?: number };
  sideboard?: { max: number };
  copies: number;
  commander?: 'commander' | 'oathbreaker';
  bannedAsCompanion?: readonly string[];
}

export const FORMATS = {
  pauper: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  standard: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  pioneer: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  modern: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  legacy: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  vintage: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  commander: {
    mainboard: { min: 100, max: 100 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'commander',
    bannedAsCompanion: ['Lutri, the Spellchaser'],
  },
  oathbreaker: {
    mainboard: { min: 60, max: 60 },
    sideboard: { max: 0 },
    copies: 1,
    commander: 'oathbreaker',
  },
} as const satisfies Record<string, FormatLimits>;

export type DeckFormat = keyof typeof FORMATS;
