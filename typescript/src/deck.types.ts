export type DeckCardLegality = 'legal' | 'not_legal' | 'banned' | 'restricted';

export interface DeckCard {
  id: string;
  oracleId: string;
  name: string;
  amount: number;
  typeLine: string;
  manaValue: number;
  manaCost: string | null;
  oracleText: string | null;
  power: string | null;
  colorIdentity: string[];
  legalities: Partial<Record<string, DeckCardLegality>>;
  // rarities of the paper and MTGO printings, only Pauper Commander needs them, for its commanders
  printedRarities?: string[];
}

export interface Deck {
  commander: DeckCard[];
  mainboard: DeckCard[];
  sideboard: DeckCard[];
  companion: DeckCard[];
}

export interface DeckCardGroup {
  name: string;
  card: DeckCard;
  // legalities differ per printing (Old School), the rules check each printing
  cards: DeckCard[];
  amount: number;
  deckCardIds: string[];
}
