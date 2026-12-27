import type {
  AppBackupPayload,
  CreateDeckInput,
  CreateVocabInput,
  Deck,
  VocabItem,
} from '../models/vocab';

/**
 * Repository Pattern: Tách hoàn toàn tầng lưu trữ khỏi UI & Business Logic.
 * Hiện tại dùng IndexedDB (Dexie). Sau này có thể cắm thêm CloudSyncAdapter (Supabase/Firebase)
 * mà không cần sửa code các module học tập.
 */
export interface IVocabRepository {
  getDecks(): Promise<Deck[]>;
  getDeckById(id: string): Promise<Deck | undefined>;
  createDeck(input: CreateDeckInput): Promise<Deck>;
  updateDeck(id: string, patch: Partial<CreateDeckInput>): Promise<void>;
  deleteDeck(id: string): Promise<void>;

  getVocabsByDeck(deckId: string): Promise<VocabItem[]>;
  getVocabsByDecks(deckIds: string[]): Promise<VocabItem[]>;
  getAllVocabs(): Promise<VocabItem[]>;
  createVocab(input: CreateVocabInput): Promise<VocabItem>;
  bulkCreateVocabs(inputs: CreateVocabInput[]): Promise<VocabItem[]>;
  updateVocab(id: string, patch: Partial<CreateVocabInput>): Promise<void>;
  deleteVocab(id: string): Promise<void>;
  bulkDeleteVocabs(ids: string[]): Promise<void>;
  addVocabsToDeck(deckId: string, vocabIds: string[]): Promise<void>;
  removeVocabFromDeck(deckId: string, vocabId: string): Promise<void>;

  recordReviewResult(vocabId: string, isCorrect: boolean): Promise<void>;

  exportBackup(): Promise<AppBackupPayload>;
  importBackup(payload: AppBackupPayload, mode: 'merge' | 'replace'): Promise<{ decksCount: number; itemsCount: number }>;
}

export interface IAudioProvider {
  isSupported(): boolean;
  speak(text: string, rate?: number): void;
  stop(): void;
  getRate(): number;
  setRate(rate: number): void;
  subscribe(listener: (rate: number) => void): () => void;
}

/**
 * Extension point cho các chế độ học tương lai (Flashcard, Listening, Typing, Dictation...)
 */
export interface StudyModeDescriptor {
  id: string;
  name: string;
  description: string;
  minWords: number;
  status: 'active' | 'coming_soon';
}
