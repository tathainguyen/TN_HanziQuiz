import {
  Edit3,
  FileSpreadsheet,
  PenTool,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { getVocabDeckIds, type VocabItem } from '../../core/models/vocab';
import { autoGeneratePinyin, matchesVocabQuery } from '../../core/utils/chinese';
import { SPEECH_RATE_PRESETS, useSpeechRate } from '../../services/audio/webSpeechAudio';
import { db } from '../../services/storage/db';
import { vocabRepository } from '../../services/storage/indexedDbRepository';
import { SpeakButton } from '../../shared/components/SpeakButton';
import { BulkImportModal } from '../decks/components/BulkImportModal';
import { VocabFormModal } from '../decks/components/VocabFormModal';

interface LibraryViewProps {
  onInspectHanzi: (word: { hanzi: string; pinyin?: string; meaning?: string }) => void;
}

export function LibraryView({ onInspectHanzi }: LibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deckFilter, setDeckFilter] = useState<string>('all');
  const [speechRate, setSpeechRate] = useSpeechRate();

  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [editingVocab, setEditingVocab] = useState<VocabItem | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  const decks = useLiveQuery(async () => {
    const list = await db.decks.orderBy('createdAt').reverse().toArray();
    return list.filter((d) => !d.deletedAt);
  }, []);

  const allVocabs = useLiveQuery(async () => {
    const list = await db.vocabs.toArray();
    return list.filter((v) => !v.deletedAt).sort((a, b) => b.createdAt - a.createdAt);
  }, []);

  const deckNameMap = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    for (const d of decks ?? []) {
      map.set(d.id, { name: d.name, color: d.color });
    }
    return map;
  }, [decks]);

  const filteredVocabs = useMemo(() => {
    if (!allVocabs) return [];
    return allVocabs.filter((v) => {
      const ids = getVocabDeckIds(v);
      if (deckFilter === 'unassigned' && ids.length > 0) return false;
      if (deckFilter !== 'all' && deckFilter !== 'unassigned' && !ids.includes(deckFilter)) {
        return false;
      }
      return matchesVocabQuery(
        {
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          meaning: v.meaning,
          partOfSpeech: v.meta.partOfSpeech,
          sinoVietnamese: v.meta.sinoVietnamese,
        },
        searchQuery,
      );
    });
  }, [allVocabs, deckFilter, searchQuery]);

  const handleDeleteVocab = async (item: VocabItem) => {
    if (
      !window.confirm(
        `Xóa vĩnh viễn từ "${item.hanzi}" (${item.meaning}) khỏi Kho từ vựng và tất cả các Bộ từ?`,
      )
    ) {
      return;
    }
    await vocabRepository.deleteVocab(item.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Kho từ vựng</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Kho lưu trữ chung tất cả từ vựng của bạn ({allVocabs?.length ?? 0} từ) — tìm nhanh, nghe đọc, xem nét viết và tái sử dụng cho mọi Bộ từ.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBulkModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
          >
            <FileSpreadsheet className="h-4 w-4 text-sky-600" />
            Nhập hàng loạt
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingVocab(null);
              setVocabModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Thêm từ mới
          </button>
        </div>
      </div>

      {/* Thanh tìm kiếm + Lọc theo bộ + Chỉnh tốc độ đọc */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo Chữ Hán, Pinyin, Nghĩa hoặc Loại từ (vd: trợ từ)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-9 pl-10 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Xóa từ khóa"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={deckFilter}
              onChange={(e) => setDeckFilter(e.target.value)}
              aria-label="Lọc theo bộ từ"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-sky-400"
            >
              <option value="all">Tất cả bộ từ ({allVocabs?.length ?? 0})</option>
              <option value="unassigned">Chưa gắn vào bộ nào</option>
              {(decks ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
              <Volume2 className="h-4 w-4 shrink-0 text-sky-600" />
              <span className="text-xs font-medium text-slate-500">Đọc:</span>
              <select
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="bg-transparent text-xs font-bold text-sky-700 outline-none"
                aria-label="Tốc độ đọc phát âm"
              >
                {SPEECH_RATE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                {!SPEECH_RATE_PRESETS.some((p) => Math.abs(p.value - speechRate) < 0.01) && (
                  <option value={speechRate}>{speechRate}x</option>
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

      {!allVocabs ? (
        <div className="py-12 text-center text-sm text-slate-400">Đang tải Kho từ vựng...</div>
      ) : filteredVocabs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
          <p className="text-base font-semibold text-slate-700">
            {allVocabs.length === 0 ? 'Kho từ vựng đang trống' : 'Không tìm thấy từ vựng phù hợp'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {allVocabs.length === 0
              ? 'Bấm "Thêm từ mới" hoặc "Nhập hàng loạt" để bắt đầu xây dựng kho từ của bạn.'
              : 'Thử nhập từ khóa khác hoặc chuyển bộ lọc sang "Tất cả bộ từ".'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredVocabs.map((item) => {
            const itemDeckIds = getVocabDeckIds(item);
            const totalAttempts = (item.progress?.correctCount ?? 0) + (item.progress?.wrongCount ?? 0);
            const accuracy =
              totalAttempts > 0
                ? Math.round(((item.progress?.correctCount ?? 0) / totalAttempts) * 100)
                : null;

            return (
              <div
                key={item.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-sky-200 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectHanzi({
                            hanzi: item.hanzi,
                            pinyin: item.pinyin,
                            meaning: item.meaning,
                          })
                        }
                        title="Bấm để xem cách viết & tập viết"
                        className="font-hanzi text-2xl font-bold text-slate-900 transition hover:text-sky-700"
                      >
                        {item.hanzi}
                      </button>
                      <span className="text-sm font-semibold text-sky-700">{item.pinyin}</span>
                      {item.meta.partOfSpeech && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {item.meta.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-700">{item.meaning}</p>
                    {item.meta.notes && (
                      <p className="mt-0.5 text-xs text-slate-500">Ghi chú: {item.meta.notes}</p>
                    )}
                    {item.meta.example && (
                      <div className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-sky-100/80 bg-sky-50/40 px-3 py-2 text-xs">
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-hanzi text-sm font-medium text-slate-800">
                            {item.meta.example}
                          </p>
                          <p className="text-[11px] font-medium text-sky-700">
                            {item.meta.examplePinyin || autoGeneratePinyin(item.meta.example)}
                          </p>
                          {item.meta.exampleMeaning && (
                            <p className="text-slate-600">{item.meta.exampleMeaning}</p>
                          )}
                        </div>
                        <SpeakButton
                          text={item.meta.example}
                          className="shrink-0"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <div className="flex items-center gap-1">
                      <SpeakButton text={item.hanzi} />
                      <button
                        type="button"
                        onClick={() =>
                          onInspectHanzi({
                            hanzi: item.hanzi,
                            pinyin: item.pinyin,
                            meaning: item.meaning,
                          })
                        }
                        title="Xem cách viết & tập viết từng nét"
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 active:scale-95"
                      >
                        <PenTool className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Viết</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVocab(item);
                          setVocabModalOpen(true);
                        }}
                        title="Sửa từ"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVocab(item)}
                        title="Xóa vĩnh viễn khỏi Kho"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thanh chân thẻ: Bộ từ đang chứa + Thống kê đúng/sai */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
                  <div className="flex flex-wrap gap-1">
                    {itemDeckIds.length === 0 ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-500">
                        Chưa gắn bộ
                      </span>
                    ) : (
                      itemDeckIds.map((dId) => {
                        const info = deckNameMap.get(dId);
                        if (!info) return null;
                        return (
                          <span
                            key={dId}
                            className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-800"
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: info.color }}
                            />
                            {info.name}
                          </span>
                        );
                      })
                    )}
                  </div>

                  {accuracy !== null && (
                    <span
                      className={`font-semibold ${
                        accuracy >= 80
                          ? 'text-emerald-600'
                          : accuracy >= 50
                            ? 'text-sky-600'
                            : 'text-rose-600'
                      }`}
                    >
                      Đúng {accuracy}% ({item.progress.correctCount}/{totalAttempts})
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VocabFormModal
        open={vocabModalOpen}
        onClose={() => setVocabModalOpen(false)}
        availableDecks={decks ?? []}
        editingItem={editingVocab}
        onSubmit={async (input) => {
          if (editingVocab) {
            await vocabRepository.updateVocab(editingVocab.id, input);
          } else {
            await vocabRepository.createVocab(input);
          }
        }}
      />

      <BulkImportModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        deckId={deckFilter !== 'all' && deckFilter !== 'unassigned' ? deckFilter : undefined}
        onImport={async (inputs) => {
          await vocabRepository.bulkCreateVocabs(inputs);
        }}
      />
    </div>
  );
}
