export interface FormatLimits {
  mainboard: { min: number; max?: number };
  sideboard?: { max: number };
  copies: number;
}

export const FORMATS = {
  pauper: { mainboard: { min: 60 }, sideboard: { max: 15 }, copies: 4 },
} as const satisfies Record<string, FormatLimits>;

export type DeckFormat = keyof typeof FORMATS;
