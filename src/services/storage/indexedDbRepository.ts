import type { IVocabRepository } from '../../core/interfaces/repositories';
import {
  DECK_COLORS,
  SCHEMA_VERSION,
  createDefaultProgress,
  type AppBackupPayload,
  type CreateDeckInput,
  type CreateVocabInput,
  type Deck,
  type VocabItem,
} from '../../core/models/vocab';
import { createId } from '../../core/utils/chinese';
import { HSK1_STARTER_DECK } from '../seed/starterData';
import { db } from './db';

const SEED_FLAG_KEY = 'tn_hanziquiz_seeded_v1';

class IndexedDbVocabRepository implements IVocabRepository {
  private seedPromise: Promise<void> | null = null;

  ensureSeeded(): Promise<void> {
    if (!this.seedPromise) {
      this.seedPromise = this.runSeedOnce();
    }
    return this.seedPromise;
  }

  private async runSeedOnce(): Promise<void> {
    if (localStorage.getItem(SEED_FLAG_KEY) === '1') {
      return;
    }

    const existingCount = await db.decks.count();
    if (existingCount > 0) {
      localStorage.setItem(SEED_FLAG_KEY, '1');
      return;
    }

    const now = Date.now();
    const deckId = 'starter-deck-hsk1';
    const deck: Deck = {
      id: deckId,
      name: HSK1_STARTER_DECK.name,
      description: HSK1_STARTER_DECK.description,
      color: HSK1_STARTER_DECK.color,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const items: VocabItem[] = HSK1_STARTER_DECK.items.map((item, idx) => ({
      id: `starter-word-hsk1-${idx + 1}`,
      deckId,
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      meaning: item.meaning,
      meta: {
        sinoVietnamese: item.sinoVietnamese,
        example: item.example,
        tags: ['HSK1'],
      },
      progress: createDefaultProgress(),
      createdAt: now + idx,
      updatedAt: now + idx,
      deletedAt: null,
    }));

    await db.transaction('rw', db.decks, db.vocabs, async () => {
      await db.decks.put(deck);
      await db.vocabs.bulkPut(items);
    });

    localStorage.setItem(SEED_FLAG_KEY, '1');
  }

  async getDecks(): Promise<Deck[]> {
    const all = await db.decks.orderBy('createdAt').reverse().toArray();
    return all.filter((d) => !d.deletedAt);
  }

  async getDeckById(id: string): Promise<Deck | undefined> {
    const deck = await db.decks.get(id);
    if (!deck || deck.deletedAt) return undefined;
    return deck;
  }

  async createDeck(input: CreateDeckInput): Promise<Deck> {
    const now = Date.now();
    const deck: Deck = {
      id: createId(),
      name: input.name.trim(),
      description: (input.description ?? '').trim(),
      color: input.color ?? DECK_COLORS[Math.floor(Math.random() * DECK_COLORS.length)],
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await db.decks.add(deck);
    return deck;
  }

  async updateDeck(id: string, patch: Partial<CreateDeckInput>): Promise<void> {
    await db.decks.update(id, {
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
      updatedAt: Date.now(),
    });
  }

  async deleteDeck(id: string): Promise<void> {
    await db.transaction('rw', db.decks, db.vocabs, async () => {
      await db.vocabs.where('deckId').equals(id).delete();
      await db.decks.delete(id);
    });
  }

  async getVocabsByDeck(deckId: string): Promise<VocabItem[]> {
    const rows = await db.vocabs.where('deckId').equals(deckId).sortBy('createdAt');
    return rows.filter((v) => !v.deletedAt);
  }

  async getVocabsByDecks(deckIds: string[]): Promise<VocabItem[]> {
    if (deckIds.length === 0) return [];
    const rows = await db.vocabs.where('deckId').anyOf(deckIds).toArray();
    return rows.filter((v) => !v.deletedAt).sort((a, b) => a.createdAt - b.createdAt);
  }

  async getAllVocabs(): Promise<VocabItem[]> {
    const rows = await db.vocabs.toArray();
    return rows.filter((v) => !v.deletedAt).sort((a, b) => a.createdAt - b.createdAt);
  }

  async createVocab(input: CreateVocabInput): Promise<VocabItem> {
    const now = Date.now();
    const item: VocabItem = {
      id: createId(),
      deckId: input.deckId,
      hanzi: input.hanzi.trim(),
      pinyin: input.pinyin.trim(),
      meaning: input.meaning.trim(),
      meta: {
        sinoVietnamese: input.sinoVietnamese?.trim() || undefined,
        example: input.example?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        tags: input.tags ?? [],
      },
      progress: createDefaultProgress(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await db.vocabs.add(item);
    await db.decks.update(input.deckId, { updatedAt: now });
    return item;
  }

  async bulkCreateVocabs(inputs: CreateVocabInput[]): Promise<VocabItem[]> {
    if (inputs.length === 0) return [];
    const baseTime = Date.now();
    const items: VocabItem[] = inputs.map((input, idx) => ({
      id: createId(),
      deckId: input.deckId,
      hanzi: input.hanzi.trim(),
      pinyin: input.pinyin.trim(),
      meaning: input.meaning.trim(),
      meta: {
        sinoVietnamese: input.sinoVietnamese?.trim() || undefined,
        example: input.example?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        tags: input.tags ?? [],
      },
      progress: createDefaultProgress(),
      createdAt: baseTime + idx,
      updatedAt: baseTime + idx,
      deletedAt: null,
    }));

    await db.transaction('rw', db.decks, db.vocabs, async () => {
      await db.vocabs.bulkAdd(items);
      const uniqueDeckIds = Array.from(new Set(inputs.map((i) => i.deckId)));
      for (const deckId of uniqueDeckIds) {
        await db.decks.update(deckId, { updatedAt: baseTime });
      }
    });

    return items;
  }

  async updateVocab(id: string, patch: Partial<Omit<CreateVocabInput, 'deckId'>>): Promise<void> {
    const existing = await db.vocabs.get(id);
    if (!existing) return;

    const now = Date.now();
    await db.vocabs.update(id, {
      hanzi: patch.hanzi !== undefined ? patch.hanzi.trim() : existing.hanzi,
      pinyin: patch.pinyin !== undefined ? patch.pinyin.trim() : existing.pinyin,
      meaning: patch.meaning !== undefined ? patch.meaning.trim() : existing.meaning,
      meta: {
        ...existing.meta,
        ...(patch.sinoVietnamese !== undefined
          ? { sinoVietnamese: patch.sinoVietnamese.trim() || undefined }
          : {}),
        ...(patch.example !== undefined ? { example: patch.example.trim() || undefined } : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes.trim() || undefined } : {}),
        ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
      },
      updatedAt: now,
    });
  }

  async deleteVocab(id: string): Promise<void> {
    await db.vocabs.delete(id);
  }

  async recordReviewResult(vocabId: string, isCorrect: boolean): Promise<void> {
    const existing = await db.vocabs.get(vocabId);
    if (!existing) return;

    const now = Date.now();
    const prev = existing.progress ?? createDefaultProgress();
    const nextStreak = isCorrect ? prev.streak + 1 : 0;
    const nextEase = Math.max(1.3, prev.easeFactor + (isCorrect ? 0.1 : -0.2));
    // Khoảng cách ôn tập SRS đơn giản (ngày) để sẵn dữ liệu cho Phase 2
    const intervalDays = isCorrect ? Math.min(60, Math.pow(2, Math.max(0, nextStreak - 1))) : 0;

    await db.vocabs.update(vocabId, {
      progress: {
        correctCount: prev.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prev.wrongCount + (isCorrect ? 0 : 1),
        streak: nextStreak,
        lastReviewedAt: now,
        nextReviewAt: now + intervalDays * 24 * 60 * 60 * 1000,
        easeFactor: Number(nextEase.toFixed(2)),
      },
      updatedAt: now,
    });
  }

  async exportBackup(): Promise<AppBackupPayload> {
    const [decks, items] = await Promise.all([this.getDecks(), this.getAllVocabs()]);
    return {
      schemaVersion: SCHEMA_VERSION,
      app: 'TN_HanziQuiz',
      exportedAt: new Date().toISOString(),
      decks,
      items,
    };
  }

  async importBackup(
    payload: AppBackupPayload,
    mode: 'merge' | 'replace',
  ): Promise<{ decksCount: number; itemsCount: number }> {
    if (!payload || !Array.isArray(payload.decks) || !Array.isArray(payload.items)) {
      throw new Error('File sao lưu không hợp lệ.');
    }

    await db.transaction('rw', db.decks, db.vocabs, async () => {
      if (mode === 'replace') {
        await db.vocabs.clear();
        await db.decks.clear();
      }
      if (payload.decks.length > 0) {
        await db.decks.bulkPut(payload.decks);
      }
      if (payload.items.length > 0) {
        await db.vocabs.bulkPut(payload.items);
      }
    });

    return {
      decksCount: payload.decks.length,
      itemsCount: payload.items.length,
    };
  }
}

export const vocabRepository = new IndexedDbVocabRepository();
