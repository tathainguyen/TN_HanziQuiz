import Dexie, { type EntityTable } from 'dexie';
import type { Deck, VocabItem } from '../../core/models/vocab';

export interface CachedAudioEntry {
  key: string;
  dataUrl: string;
  updatedAt: number;
}

export class HanziQuizDatabase extends Dexie {
  decks!: EntityTable<Deck, 'id'>;
  vocabs!: EntityTable<VocabItem, 'id'>;
  audioCache!: EntityTable<CachedAudioEntry, 'key'>;

  constructor() {
    super('TN_HanziQuiz_DB');

    // Schema v1 giữ nguyên để tương thích dữ liệu cũ
    this.version(1).stores({
      decks: 'id, name, createdAt, updatedAt, deletedAt',
      vocabs: 'id, deckId, hanzi, pinyin, createdAt, updatedAt, deletedAt',
    });

    // Schema v2 bổ sung bảng cache MP3 phát âm offline (đồng bộ cho Android & Web)
    this.version(2).stores({
      decks: 'id, name, createdAt, updatedAt, deletedAt',
      vocabs: 'id, deckId, hanzi, pinyin, createdAt, updatedAt, deletedAt',
      audioCache: 'key, updatedAt',
    });
  }
}

export const db = new HanziQuizDatabase();
