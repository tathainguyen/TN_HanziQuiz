import type { IVocabRepository } from '../../core/interfaces/repositories';
import {
  DECK_COLORS,
  SCHEMA_VERSION,
  createDefaultProgress,
  getVocabDeckIds,
  type AppBackupPayload,
  type CreateDeckInput,
  type CreateVocabInput,
  type Deck,
  type VocabItem,
} from '../../core/models/vocab';
import { createId } from '../../core/utils/chinese';
import { lookupHsk3Exact } from '../dictionary/hsk3Loader';
import { HSK1_STARTER_DECK } from '../seed/starterData';
import {
  getAllCharMnemonics,
  getAllRadicalProgress,
  mergeImportedCharMnemonics,
  mergeImportedRadicalProgress,
} from './charStudyStore';
import { db } from './db';

const SEED_FLAG_KEY = 'tn_hanziquiz_seeded_v1';

function normalizeDeckIds(input: Pick<CreateVocabInput, 'deckId' | 'deckIds'>): string[] {
  if (Array.isArray(input.deckIds)) {
    return Array.from(new Set(input.deckIds.filter(Boolean)));
  }
  return input.deckId ? [input.deckId] : [];
}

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
      await this.backfillStarterExampleMeanings();
      return;
    }

    const existingCount = await db.decks.count();
    if (existingCount > 0) {
      localStorage.setItem(SEED_FLAG_KEY, '1');
      await this.backfillStarterExampleMeanings();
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
      deckIds: [deckId],
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      meaning: item.meaning,
      meta: {
        partOfSpeech: lookupHsk3Exact(item.hanzi)?.partOfSpeech,
        sinoVietnamese: item.sinoVietnamese,
        example: item.example,
        exampleMeaning: item.exampleMeaning,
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

  /**
   * Bổ sung nghĩa tiếng Việt cho câu ví dụ của 20 từ mẫu HSK 1 trên dữ liệu cũ (không đụng tiến độ học).
   */
  private async backfillStarterExampleMeanings(): Promise<void> {
    const meaningByExample = new Map<string, string>();
    for (const seed of HSK1_STARTER_DECK.items) {
      if (seed.example && seed.exampleMeaning) {
        meaningByExample.set(seed.example, seed.exampleMeaning);
      }
    }

    const existing = await db.vocabs.toArray();
    for (const item of existing) {
      const patchMeta: Partial<VocabItem['meta']> = {};
      if (item.meta?.example && !item.meta.exampleMeaning) {
        const matchedMeaning = meaningByExample.get(item.meta.example);
        if (matchedMeaning) {
          patchMeta.exampleMeaning = matchedMeaning;
        }
      }
      if (!item.meta?.partOfSpeech) {
        const hskPos = lookupHsk3Exact(item.hanzi)?.partOfSpeech;
        if (hskPos) {
          patchMeta.partOfSpeech = hskPos;
        }
      }
      if (Object.keys(patchMeta).length > 0) {
        await db.vocabs.update(item.id, {
          meta: {
            ...item.meta,
            ...patchMeta,
          },
        });
      }
    }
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

  /**
   * Xóa bộ từ nhưng GIỮ LẠI toàn bộ từ vựng trong Kho từ vựng (chỉ gỡ liên kết với bộ bị xóa).
   */
  async deleteDeck(id: string): Promise<void> {
    const now = Date.now();
    await db.transaction('rw', db.decks, db.vocabs, async () => {
      const all = await db.vocabs.toArray();
      for (const item of all) {
        const ids = getVocabDeckIds(item);
        if (ids.includes(id)) {
          const remaining = ids.filter((dId) => dId !== id);
          await db.vocabs.update(item.id, {
            deckIds: remaining,
            deckId: remaining[0] ?? '',
            updatedAt: now,
          });
        }
      }
      await db.decks.delete(id);
    });
  }

  async getVocabsByDeck(deckId: string): Promise<VocabItem[]> {
    const rows = await db.vocabs.toArray();
    return rows
      .filter((v) => !v.deletedAt && getVocabDeckIds(v).includes(deckId))
      .sort((a, b) => a.createdAt - b.createdAt);
  }

  async getVocabsByDecks(deckIds: string[]): Promise<VocabItem[]> {
    if (deckIds.length === 0) return [];
    const targetSet = new Set(deckIds);
    const rows = await db.vocabs.toArray();
    return rows
      .filter((v) => !v.deletedAt && getVocabDeckIds(v).some((id) => targetSet.has(id)))
      .sort((a, b) => a.createdAt - b.createdAt);
  }

  async getAllVocabs(): Promise<VocabItem[]> {
    const rows = await db.vocabs.toArray();
    return rows.filter((v) => !v.deletedAt).sort((a, b) => a.createdAt - b.createdAt);
  }

  async createVocab(input: CreateVocabInput): Promise<VocabItem> {
    const now = Date.now();
    const deckIds = normalizeDeckIds(input);
    const item: VocabItem = {
      id: createId(),
      deckId: deckIds[0] ?? '',
      deckIds,
      hanzi: input.hanzi.trim(),
      pinyin: input.pinyin.trim(),
      meaning: input.meaning.trim(),
      meta: {
        partOfSpeech: input.partOfSpeech?.trim() || undefined,
        sinoVietnamese: input.sinoVietnamese?.trim() || undefined,
        example: input.example?.trim() || undefined,
        examplePinyin: input.examplePinyin?.trim() || undefined,
        exampleMeaning: input.exampleMeaning?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        tags: input.tags ?? [],
      },
      progress: createDefaultProgress(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await db.vocabs.add(item);
    for (const dId of deckIds) {
      await db.decks.update(dId, { updatedAt: now });
    }
    return item;
  }

  async bulkCreateVocabs(inputs: CreateVocabInput[]): Promise<VocabItem[]> {
    if (inputs.length === 0) return [];
    const baseTime = Date.now();
    const touchedDecks = new Set<string>();

    const items: VocabItem[] = inputs.map((input, idx) => {
      const deckIds = normalizeDeckIds(input);
      deckIds.forEach((dId) => touchedDecks.add(dId));
      return {
        id: createId(),
        deckId: deckIds[0] ?? '',
        deckIds,
        hanzi: input.hanzi.trim(),
        pinyin: input.pinyin.trim(),
        meaning: input.meaning.trim(),
        meta: {
          partOfSpeech: input.partOfSpeech?.trim() || lookupHsk3Exact(input.hanzi)?.partOfSpeech,
          sinoVietnamese: input.sinoVietnamese?.trim() || undefined,
          example: input.example?.trim() || undefined,
          examplePinyin: input.examplePinyin?.trim() || undefined,
          exampleMeaning: input.exampleMeaning?.trim() || undefined,
          notes: input.notes?.trim() || undefined,
          tags: input.tags ?? [],
        },
        progress: createDefaultProgress(),
        createdAt: baseTime + idx,
        updatedAt: baseTime + idx,
        deletedAt: null,
      };
    });

    await db.transaction('rw', db.decks, db.vocabs, async () => {
      await db.vocabs.bulkAdd(items);
      for (const deckId of touchedDecks) {
        await db.decks.update(deckId, { updatedAt: baseTime });
      }
    });

    return items;
  }

  async updateVocab(id: string, patch: Partial<CreateVocabInput>): Promise<void> {
    const existing = await db.vocabs.get(id);
    if (!existing) return;

    const now = Date.now();
    const nextDeckIds =
      patch.deckIds !== undefined || patch.deckId !== undefined
        ? normalizeDeckIds(patch)
        : getVocabDeckIds(existing);

    await db.vocabs.update(id, {
      deckId: nextDeckIds[0] ?? '',
      deckIds: nextDeckIds,
      hanzi: patch.hanzi !== undefined ? patch.hanzi.trim() : existing.hanzi,
      pinyin: patch.pinyin !== undefined ? patch.pinyin.trim() : existing.pinyin,
      meaning: patch.meaning !== undefined ? patch.meaning.trim() : existing.meaning,
      meta: {
        ...existing.meta,
        ...(patch.partOfSpeech !== undefined
          ? { partOfSpeech: patch.partOfSpeech.trim() || undefined }
          : {}),
        ...(patch.sinoVietnamese !== undefined
          ? { sinoVietnamese: patch.sinoVietnamese.trim() || undefined }
          : {}),
        ...(patch.example !== undefined ? { example: patch.example.trim() || undefined } : {}),
        ...(patch.examplePinyin !== undefined
          ? { examplePinyin: patch.examplePinyin.trim() || undefined }
          : {}),
        ...(patch.exampleMeaning !== undefined
          ? { exampleMeaning: patch.exampleMeaning.trim() || undefined }
          : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes.trim() || undefined } : {}),
        ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
      },
      updatedAt: now,
    });
  }

  async deleteVocab(id: string): Promise<void> {
    await db.vocabs.delete(id);
  }

  async bulkDeleteVocabs(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.vocabs.bulkDelete(ids);
  }

  async addVocabsToDeck(deckId: string, vocabIds: string[]): Promise<void> {
    if (!deckId || vocabIds.length === 0) return;
    const now = Date.now();
    await db.transaction('rw', db.decks, db.vocabs, async () => {
      for (const vocabId of vocabIds) {
        const item = await db.vocabs.get(vocabId);
        if (!item) continue;
        const current = getVocabDeckIds(item);
        if (!current.includes(deckId)) {
          const next = [...current, deckId];
          await db.vocabs.update(vocabId, {
            deckIds: next,
            deckId: next[0] ?? '',
            updatedAt: now,
          });
        }
      }
      await db.decks.update(deckId, { updatedAt: now });
    });
  }

  async removeVocabFromDeck(deckId: string, vocabId: string): Promise<void> {
    const item = await db.vocabs.get(vocabId);
    if (!item) return;
    const next = getVocabDeckIds(item).filter((id) => id !== deckId);
    await db.vocabs.update(vocabId, {
      deckIds: next,
      deckId: next[0] ?? '',
      updatedAt: Date.now(),
    });
  }

  async recordReviewResult(vocabId: string, isCorrect: boolean): Promise<void> {
    const existing = await db.vocabs.get(vocabId);
    if (!existing) return;

    const now = Date.now();
    const prev = existing.progress ?? createDefaultProgress();
    const nextStreak = isCorrect ? prev.streak + 1 : 0;
    const nextEase = Math.max(1.3, prev.easeFactor + (isCorrect ? 0.1 : -0.2));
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
    const charMnemonics = getAllCharMnemonics();
    const radicalProgress = getAllRadicalProgress();
    return {
      schemaVersion: SCHEMA_VERSION,
      app: 'TN_HanziQuiz',
      exportedAt: new Date().toISOString(),
      decks,
      items,
      ...(Object.keys(charMnemonics).length > 0 ? { charMnemonics } : {}),
      ...(Object.keys(radicalProgress).length > 0 ? { radicalProgress } : {}),
    };
  }

  async importBackup(
    payload: AppBackupPayload,
    mode: 'merge' | 'replace',
  ): Promise<{ decksCount: number; itemsCount: number }> {
    if (!payload || !Array.isArray(payload.decks) || !Array.isArray(payload.items)) {
      throw new Error('File sao lưu không hợp lệ.');
    }

    const normalizedItems: VocabItem[] = payload.items.map((item) => {
      const deckIds = getVocabDeckIds(item);
      return {
        ...item,
        deckId: deckIds[0] ?? '',
        deckIds,
      };
    });

    await db.transaction('rw', db.decks, db.vocabs, async () => {
      if (mode === 'replace') {
        await db.vocabs.clear();
        await db.decks.clear();
      }
      if (payload.decks.length > 0) {
        await db.decks.bulkPut(payload.decks);
      }
      if (normalizedItems.length > 0) {
        await db.vocabs.bulkPut(normalizedItems);
      }
    });

    mergeImportedCharMnemonics(payload.charMnemonics, mode);
    mergeImportedRadicalProgress(payload.radicalProgress, mode);

    return {
      decksCount: payload.decks.length,
      itemsCount: normalizedItems.length,
    };
  }
}

export const vocabRepository = new IndexedDbVocabRepository();
