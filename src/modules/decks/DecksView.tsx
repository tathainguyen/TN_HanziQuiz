import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  CheckCircle2,
  CloudDownload,
  Edit3,
  FileSpreadsheet,
  FolderMinus,
  Loader2,
  PenTool,
  Play,
  Plus,
  Search,
  SquareStack,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import {
  getVocabDeckIds,
  isVocabInDeck,
  type Deck,
  type VocabItem,
} from '../../core/models/vocab';
import { useBackHandler } from '../../core/navigation/backNavigation';
import { autoGeneratePinyin, extractHanziChars, matchesVocabQuery } from '../../core/utils/chinese';
import {
  SPEECH_RATE_PRESETS,
  audioProvider,
  useSpeechRate,
} from '../../services/audio/webSpeechAudio';
import { db } from '../../services/storage/db';
import { vocabRepository } from '../../services/storage/indexedDbRepository';
import { SpeakButton } from '../../shared/components/SpeakButton';
import { BulkImportModal } from './components/BulkImportModal';
import { DeckModal, type PostCreateDeckAction } from './components/DeckModal';
import { PickFromLibraryModal } from './components/PickFromLibraryModal';
import { VocabFormModal } from './components/VocabFormModal';

interface DecksViewProps {
  onStartQuizForDeck: (deckId: string) => void;
  onStartFlashcardForDeck: (deckId: string) => void;
  onInspectHanzi: (word: { hanzi: string; pinyin?: string; meaning?: string }) => void;
}

export function DecksView({
  onStartQuizForDeck,
  onStartFlashcardForDeck,
  onInspectHanzi,
}: DecksViewProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [speechRate, setSpeechRate] = useSpeechRate();

  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);

  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [editingVocab, setEditingVocab] = useState<VocabItem | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [pickModalOpen, setPickModalOpen] = useState(false);
  const [audioPrefetchState, setAudioPrefetchState] = useState<{
    running: boolean;
    done: number;
    total: number;
    message: string | null;
  }>({ running: false, done: 0, total: 0, message: null });

  // Nút Quay lại trên Android / Mobile: đang xem chi tiết bộ -> quay về danh sách bộ từ
  useBackHandler(
    Boolean(selectedDeckId),
    () => {
      setSelectedDeckId(null);
      setSearchQuery('');
    },
    50,
  );

  const decks = useLiveQuery(async () => {
    const list = await db.decks.orderBy('createdAt').reverse().toArray();
    return list.filter((d) => !d.deletedAt);
  }, []);

  const allVocabs = useLiveQuery(async () => {
    const list = await db.vocabs.toArray();
    return list.filter((v) => !v.deletedAt).sort((a, b) => a.createdAt - b.createdAt);
  }, []);

  const countsByDeck = useMemo(() => {
    const map = new Map<string, { total: number; mastered: number }>();
    for (const v of allVocabs ?? []) {
      for (const dId of getVocabDeckIds(v)) {
        const current = map.get(dId) ?? { total: 0, mastered: 0 };
        current.total += 1;
        if ((v.progress?.streak ?? 0) >= 2) {
          current.mastered += 1;
        }
        map.set(dId, current);
      }
    }
    return map;
  }, [allVocabs]);

  const selectedDeck = useMemo(
    () => (decks ?? []).find((d) => d.id === selectedDeckId) ?? null,
    [decks, selectedDeckId],
  );

  const deckVocabs = useMemo(() => {
    if (!selectedDeckId || !allVocabs) return [];
    return allVocabs
      .filter((v) => isVocabInDeck(v, selectedDeckId))
      .filter((v) =>
        matchesVocabQuery(
          {
            hanzi: v.hanzi,
            pinyin: v.pinyin,
            meaning: v.meaning,
            partOfSpeech: v.meta.partOfSpeech,
            sinoVietnamese: v.meta.sinoVietnamese,
          },
          searchQuery,
        ),
      );
  }, [allVocabs, selectedDeckId, searchQuery]);

  const handleDeleteDeck = async (deck: Deck) => {
    if (
      !window.confirm(
        `Xóa bộ từ "${deck.name}"? (Các từ vựng bên trong vẫn được giữ lại an toàn trong Kho từ vựng)`,
      )
    ) {
      return;
    }
    await vocabRepository.deleteDeck(deck.id);
    if (selectedDeckId === deck.id) setSelectedDeckId(null);
  };

  const handleRemoveFromDeck = async (deckId: string, item: VocabItem) => {
    if (
      !window.confirm(
        `Gỡ từ "${item.hanzi}" khỏi bộ từ này? (Từ vẫn được giữ lại trong Kho từ vựng)`,
      )
    ) {
      return;
    }
    await vocabRepository.removeVocabFromDeck(deckId, item.id);
  };

  const handlePrefetchDeckAudio = async (itemsInDeck: VocabItem[]) => {
    if (itemsInDeck.length === 0 || audioPrefetchState.running) return;
    if (!audioProvider.supportsOfflinePrefetch()) {
      setAudioPrefetchState({
        running: false,
        done: 0,
        total: 0,
        message:
          'Tính năng lưu MP3 offline chỉ hỗ trợ trên ứng dụng Windows PC (.exe) và Android (.apk).',
      });
      return;
    }

    const texts: string[] = [];
    for (const item of itemsInDeck) {
      texts.push(item.hanzi);
      for (const ch of extractHanziChars(item.hanzi)) {
        texts.push(ch);
      }
      if (item.meta.example) {
        texts.push(item.meta.example);
      }
    }

    setAudioPrefetchState({ running: true, done: 0, total: texts.length, message: null });
    try {
      const res = await audioProvider.prefetchAudioBatch(texts, (done, total) => {
        setAudioPrefetchState({ running: true, done, total, message: null });
      });
      setAudioPrefetchState({
        running: false,
        done: res.total,
        total: res.total,
        message:
          res.failed === 0
            ? `Đã lưu sẵn ${res.cached} âm thanh (từ, chữ đơn và ví dụ) để nghe offline!`
            : `Đã lưu ${res.cached}/${res.total} âm thanh offline (${res.failed} mục chưa tải được — kiểm tra mạng rồi thử lại).`,
      });
    } catch {
      setAudioPrefetchState({
        running: false,
        done: 0,
        total: 0,
        message: 'Không tải được âm thanh offline. Kiểm tra kết nối mạng rồi thử lại.',
      });
    }
  };

  if (selectedDeck) {
    const totalInDeck = countsByDeck.get(selectedDeck.id)?.total ?? 0;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedDeckId(null);
              setSearchQuery('');
              setAudioPrefetchState({ running: false, done: 0, total: 0, message: null });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Tất cả bộ từ
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStartFlashcardForDeck(selectedDeck.id)}
              disabled={totalInDeck < 1}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <SquareStack className="h-4 w-4" />
              Lật thẻ ({totalInDeck})
            </button>
            <button
              type="button"
              onClick={() => onStartQuizForDeck(selectedDeck.id)}
              disabled={totalInDeck < 2}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Làm trắc nghiệm ({totalInDeck} từ)
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                style={{ backgroundColor: selectedDeck.color }}
              >
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{selectedDeck.name}</h1>
                {selectedDeck.description && (
                  <p className="mt-1 text-sm text-slate-500">{selectedDeck.description}</p>
                )}
                <p className="mt-1.5 text-xs font-medium text-slate-400">
                  {totalInDeck} từ vựng • Có thể chọn thêm từ Kho từ vựng hoặc nhập thủ công
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {totalInDeck > 0 && (
                <button
                  type="button"
                  disabled={audioPrefetchState.running}
                  onClick={() =>
                    void handlePrefetchDeckAudio(
                      (allVocabs ?? []).filter((v) => isVocabInDeck(v, selectedDeck.id)),
                    )
                  }
                  title="Tải sẵn MP3 phát âm cho toàn bộ từ, từng chữ đơn và câu ví dụ trong bộ này để dùng offline"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
                >
                  {audioPrefetchState.running ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CloudDownload className="h-4 w-4" />
                  )}
                  {audioPrefetchState.running
                    ? `Đang tải ${audioPrefetchState.done}/${audioPrefetchState.total}`
                    : 'Tải âm thanh offline'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPickModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                <BookMarked className="h-4 w-4" />
                Chọn từ Kho
              </button>
              <button
                type="button"
                onClick={() => setBulkModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-900"
              >
                <Plus className="h-4 w-4" />
                Thêm thủ công
              </button>
            </div>
          </div>

          {audioPrefetchState.message && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{audioPrefetchState.message}</span>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh theo chữ Hán, Pinyin hoặc nghĩa tiếng Việt..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5">
              <Volume2 className="h-4 w-4 shrink-0 text-sky-600" />
              <span className="text-xs font-medium text-slate-500">Tốc độ đọc:</span>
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

        {deckVocabs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-700">
              {totalInDeck === 0 ? 'Bộ từ này chưa có từ vựng nào' : 'Không tìm thấy từ phù hợp'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {totalInDeck === 0
                ? 'Bạn có thể bấm "Chọn từ Kho", "Thêm thủ công" hoặc "Nhập hàng loạt".'
                : 'Thử nhập từ khóa khác nhé.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {deckVocabs.map((item, idx) => {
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
                        <span className="text-xs font-medium text-slate-400">#{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onInspectHanzi({
                              hanzi: item.hanzi,
                              pinyin: item.pinyin,
                              meaning: item.meaning,
                            })
                          }
                          title="Bấm để xem cách viết chữ Hán"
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
                      <p className="mt-1.5 text-sm font-medium text-slate-700">{item.meaning}</p>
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
                          <SpeakButton text={item.meta.example} className="shrink-0" />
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
                          onClick={() => handleRemoveFromDeck(selectedDeck.id, item)}
                          title="Gỡ khỏi bộ này (vẫn giữ trong Kho từ vựng)"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <FolderMinus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {accuracy !== null && (
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                      <span>
                        Đúng {item.progress.correctCount} / Sai {item.progress.wrongCount}
                      </span>
                      <span
                        className={`font-semibold ${
                          accuracy >= 80
                            ? 'text-emerald-600'
                            : accuracy >= 50
                              ? 'text-sky-600'
                              : 'text-rose-600'
                        }`}
                      >
                        Chính xác {accuracy}%
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <VocabFormModal
          open={vocabModalOpen}
          onClose={() => setVocabModalOpen(false)}
          deckId={selectedDeck.id}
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
          deckId={selectedDeck.id}
          onImport={async (inputs) => {
            await vocabRepository.bulkCreateVocabs(inputs);
          }}
        />

        <PickFromLibraryModal
          open={pickModalOpen}
          onClose={() => setPickModalOpen(false)}
          deckId={selectedDeck.id}
          deckName={selectedDeck.name}
          allVocabs={allVocabs ?? []}
          onConfirm={async (vocabIds) => {
            await vocabRepository.addVocabsToDeck(selectedDeck.id, vocabIds);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Bộ từ vựng</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Tổ chức từ thành từng bài học để luyện trắc nghiệm. Có thể thêm từ thủ công hoặc chọn nhanh từ Kho từ vựng.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingDeck(null);
            setDeckModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Tạo bộ từ mới
        </button>
      </div>

      {!decks ? (
        <div className="py-12 text-center text-sm text-slate-400">Đang tải bộ từ...</div>
      ) : decks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-800">Chưa có bộ từ nào</p>
          <p className="mt-1 text-sm text-slate-500">
            Bấm "Tạo bộ từ mới" để chọn từ từ Kho hoặc nhập danh sách mới và bắt đầu luyện trắc nghiệm.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => {
            const stat = countsByDeck.get(deck.id) ?? { total: 0, mastered: 0 };
            const masteryPct = stat.total > 0 ? Math.round((stat.mastered / stat.total) * 100) : 0;

            return (
              <div
                key={deck.id}
                onClick={() => setSelectedDeckId(deck.id)}
                className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
              >
                <div
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: deck.color }}
                />

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-sky-700">
                      {deck.name}
                    </h3>
                    <div
                      className="flex shrink-0 items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDeck(deck);
                          setDeckModalOpen(true);
                        }}
                        title="Sửa bộ từ"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDeck(deck)}
                        title="Xóa bộ từ"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {deck.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {deck.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{stat.total} từ vựng</span>
                      <span className="text-slate-400">Thuộc tốt: {masteryPct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${masteryPct}%`, backgroundColor: deck.color }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setSelectedDeckId(deck.id)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      Quản lý
                    </button>
                    <button
                      type="button"
                      disabled={stat.total < 1}
                      onClick={() => onStartFlashcardForDeck(deck.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <SquareStack className="h-3.5 w-3.5" />
                      Lật thẻ
                    </button>
                    <button
                      type="button"
                      disabled={stat.total < 2}
                      onClick={() => onStartQuizForDeck(deck.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-sky-600 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Trắc nghiệm
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeckModal
        open={deckModalOpen}
        onClose={() => setDeckModalOpen(false)}
        editingDeck={editingDeck}
        libraryWordCount={allVocabs?.length ?? 0}
        onSubmit={async (input, nextAction: PostCreateDeckAction) => {
          if (editingDeck) {
            await vocabRepository.updateDeck(editingDeck.id, input);
          } else {
            const created = await vocabRepository.createDeck(input);
            setSelectedDeckId(created.id);
            if (nextAction === 'pick_library') {
              setPickModalOpen(true);
            } else if (nextAction === 'add_manual') {
              setEditingVocab(null);
              setVocabModalOpen(true);
            } else if (nextAction === 'bulk_import') {
              setBulkModalOpen(true);
            }
          }
        }}
      />
    </div>
  );
}
