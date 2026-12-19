import Dexie, { type EntityTable } from 'dexie';
import type { Deck, VocabItem } from '../../core/models/vocab';

export class HanziQuizDatabase extends Dexie {
  decks!: EntityTable<Deck, 'id'>;
  vocabs!: EntityTable<VocabItem, 'id'>;

  constructor() {
    super('TN_HanziQuiz_DB');

    // Schema v1 — có sẵn index cho deckId, updatedAt, deletedAt để sẵn sàng đồng bộ Cloud về sau
    this.version(1).stores({
      decks: 'id, name, createdAt, updatedAt, deletedAt',
      vocabs: 'id, deckId, hanzi, pinyin, createdAt, updatedAt, deletedAt',
    });
  }
}

export const db = new HanziQuizDatabase();
