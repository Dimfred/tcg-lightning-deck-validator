export type DeckCardLegality = 'legal' | 'not_legal' | 'banned' | 'restricted';

export interface DeckCard {
  id: string;
  name: string;
  amount: number;
  typeLine: string;
  oracleText: string | null;
  legalities: Partial<Record<string, DeckCardLegality>>;
}

export interface Deck {
  mainboard: DeckCard[];
  sideboard: DeckCard[];
}

export interface DeckCardGroup {
  name: string;
  card: DeckCard;
  amount: number;
  deckCardIds: string[];
}
