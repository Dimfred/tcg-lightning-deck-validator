export interface FormatLimits {
  mainboard: { min: number; max?: number };
  sideboard?: { max: number };
  copies: number;
  commander?: boolean;
}

export const FORMATS = {
  pauper: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
  commander: {
    mainboard: { min: 100, max: 100 },
    sideboard: { max: 0 },
    copies: 1,
    commander: true,
  },
} as const satisfies Record<string, FormatLimits>;

export type DeckFormat = keyof typeof FORMATS;
