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

export const PART_OF_SPEECH_OPTIONS = [
  'Danh từ',
  'Động từ',
  'Tính từ',
  'Phó từ',
  'Trợ từ',
  'Lượng từ',
  'Đại từ',
  'Giới từ',
  'Liên từ',
  'Số từ',
  'Thán từ',
  'Thành ngữ / Cụm từ',
] as const;

export interface VocabMeta {
  partOfSpeech?: string;
  sinoVietnamese?: string;
  example?: string;
  examplePinyin?: string;
  exampleMeaning?: string;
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
  /** Trường tương thích cũ (lưu ID bộ đầu tiên hoặc chuỗi rỗng nếu chưa gắn bộ) */
  deckId: string;
  /** Danh sách bộ từ chứa từ này (1 từ trong Kho có thể thuộc 0, 1 hoặc nhiều Bộ từ) */
  deckIds?: string[];
  hanzi: string;
  pinyin: string;
  meaning: string;
  meta: VocabMeta;
  progress: VocabProgress;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export function getVocabDeckIds(item: Pick<VocabItem, 'deckId' | 'deckIds'>): string[] {
  if (Array.isArray(item.deckIds)) {
    return item.deckIds.filter(Boolean);
  }
  return item.deckId ? [item.deckId] : [];
}

export function isVocabInDeck(
  item: Pick<VocabItem, 'deckId' | 'deckIds'>,
  deckId: string,
): boolean {
  return getVocabDeckIds(item).includes(deckId);
}

export interface CreateDeckInput {
  name: string;
  description?: string;
  color?: string;
}

export interface CreateVocabInput {
  deckId?: string;
  deckIds?: string[];
  hanzi: string;
  pinyin: string;
  meaning: string;
  partOfSpeech?: string;
  sinoVietnamese?: string;
  example?: string;
  examplePinyin?: string;
  exampleMeaning?: string;
  notes?: string;
  tags?: string[];
}

export interface AppBackupPayload {
  schemaVersion: number;
  app: 'TN_HanziQuiz';
  exportedAt: string;
  decks: Deck[];
  items: VocabItem[];
  /** Mẹo liên tưởng cá nhân theo từng chữ Hán đơn (tùy chọn — tương thích ngược 100%) */
  charMnemonics?: Record<string, string>;
  /** Tiến độ học 60 bộ thủ cốt lõi HSK 1–3 (tùy chọn — tương thích ngược 100%) */
  radicalProgress?: Record<
    string,
    { mastered: boolean; correct: number; wrong: number; updatedAt: number }
  >;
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
