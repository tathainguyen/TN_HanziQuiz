export const SCHEMA_VERSION = 1;

export interface Deck {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface VocabMeta {
  sinoVietnamese?: string;
  example?: string;
  notes?: string;
  tags: string[];
}

export interface VocabProgress {
  correctCount: number;
  wrongCount: number;
  streak: number;
  lastReviewedAt?: number;
  nextReviewAt?: number;
  easeFactor: number;
}

export interface VocabItem {
  id: string;
  deckId: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  meta: VocabMeta;
  progress: VocabProgress;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface CreateDeckInput {
  name: string;
  description?: string;
  color?: string;
}

export interface CreateVocabInput {
  deckId: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  sinoVietnamese?: string;
  example?: string;
  notes?: string;
  tags?: string[];
}

export interface AppBackupPayload {
  schemaVersion: number;
  app: 'TN_HanziQuiz';
  exportedAt: string;
  decks: Deck[];
  items: VocabItem[];
}

export const DECK_COLORS = [
  '#0284c7', // Xanh biển (Ocean)
  '#2563eb', // Xanh lam (Cobalt)
  '#0d9488', // Xanh ngọc (Teal)
  '#0891b2', // Xanh cyan (Lagoon)
  '#0369a1', // Xanh đại dương (Deep Sea)
  '#4f46e5', // Chàm dịu (Indigo)
  '#059669', // Lục bảo dịu (Seafoam)
  '#475569', // Xám xanh (Slate)
] as const;

export function createDefaultProgress(): VocabProgress {
  return {
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    easeFactor: 2.5,
  };
}
