import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Lightbulb,
  PenTool,
  Play,
  Puzzle,
  RotateCcw,
  RotateCw,
  Settings2,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import {
  FLASHCARD_DIRECTION_MODES,
  type FlashcardDirectionMode,
  type FlashcardFaceFormat,
  type FlashcardItem,
  type FlashcardReviewRecord,
  type FlashcardSessionResult,
} from '../../core/models/flashcard';
import { getVocabDeckIds, type VocabItem } from '../../core/models/vocab';
import { useBackHandler } from '../../core/navigation/backNavigation';
import { autoGeneratePinyin, extractHanziChars } from '../../core/utils/chinese';
import { audioProvider } from '../../services/audio/webSpeechAudio';
import {
  buildFlashcardRadicalHint,
  decomposeHanziChar,
} from '../../services/hanzi/hanziDecomposition';
import { getCharMnemonic } from '../../services/storage/charStudyStore';
import { db } from '../../services/storage/db';
import { vocabRepository } from '../../services/storage/indexedDbRepository';
import { SpeakButton } from '../../shared/components/SpeakButton';
import { generateFlashcards, isVocabDueForSrs } from './engine/flashcardEngine';

interface FlashcardViewProps {
  initialDeckId?: string | null;
  onClearInitialDeck?: () => void;
  onInspectHanzi: (word: { hanzi: string; pinyin?: string; meaning?: string }) => void;
}

type FlashcardPhase = 'setup' | 'studying' | 'summary';

function formatFaceLabel(format: FlashcardFaceFormat): string {
  switch (format) {
    case 'hanzi':
      return 'Chữ Hán';
    case 'pinyin':
      return 'Pinyin';
    case 'meaning':
      return 'Nghĩa Việt';
    case 'pinyin_meaning':
      return 'Pinyin + Nghĩa';
    case 'hanzi_pinyin':
      return 'Chữ Hán + Pinyin';
    case 'hanzi_meaning':
      return 'Chữ Hán + Nghĩa';
  }
}

function renderCardFaceContent(vocab: VocabItem, format: FlashcardFaceFormat) {
  switch (format) {
    case 'hanzi':
      return (
        <p className="font-hanzi text-5xl font-bold tracking-wide text-slate-900 sm:text-6xl">
          {vocab.hanzi}
        </p>
      );
    case 'pinyin':
      return (
        <p className="text-3xl font-extrabold text-sky-700 sm:text-4xl">{vocab.pinyin}</p>
      );
    case 'meaning':
      return (
        <div className="space-y-2">
          <p className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{vocab.meaning}</p>
          {vocab.meta.partOfSpeech && (
            <span className="inline-block rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-600">
              {vocab.meta.partOfSpeech}
            </span>
          )}
        </div>
      );
    case 'pinyin_meaning':
      return (
        <div className="space-y-2.5">
          <p className="text-3xl font-extrabold text-sky-700 sm:text-4xl">{vocab.pinyin}</p>
          <p className="text-xl font-bold text-slate-800 sm:text-2xl">{vocab.meaning}</p>
          {vocab.meta.partOfSpeech && (
            <span className="inline-block rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-600">
              {vocab.meta.partOfSpeech}
            </span>
          )}
        </div>
      );
    case 'hanzi_pinyin':
      return (
        <div className="space-y-2">
          <p className="font-hanzi text-5xl font-bold tracking-wide text-slate-900 sm:text-6xl">
            {vocab.hanzi}
          </p>
          <p className="text-xl font-bold text-sky-700 sm:text-2xl">{vocab.pinyin}</p>
        </div>
      );
    case 'hanzi_meaning':
      return (
        <div className="space-y-2">
          <p className="font-hanzi text-5xl font-bold tracking-wide text-slate-900 sm:text-6xl">
            {vocab.hanzi}
          </p>
          <p className="text-lg font-bold text-slate-700 sm:text-xl">{vocab.meaning}</p>
        </div>
      );
  }
}

export function FlashcardView({
  initialDeckId,
  onClearInitialDeck,
  onInspectHanzi,
}: FlashcardViewProps) {
  const decks = useLiveQuery(async () => {
    const list = await db.decks.orderBy('createdAt').reverse().toArray();
    return list.filter((d) => !d.deletedAt);
  }, []);

  const allVocabs = useLiveQuery(async () => {
    const list = await db.vocabs.toArray();
    return list.filter((v) => !v.deletedAt);
  }, []);

  const [phase, setPhase] = useState<FlashcardPhase>('setup');
  const [useWholeLibrary, setUseWholeLibrary] = useState(false);
  const [onlyDueSrs, setOnlyDueSrs] = useState(false);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [mode, setMode] = useState<FlashcardDirectionMode>('mixed');
  const [shuffleCards, setShuffleCards] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [cardCount, setCardCount] = useState<number | 'all'>('all');

  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showRadicalHint, setShowRadicalHint] = useState(false);
  const [records, setRecords] = useState<FlashcardReviewRecord[]>([]);
  const [sessionResult, setSessionResult] = useState<FlashcardSessionResult | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const lastOrderRef = useRef<string[]>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Nút Quay lại trên Android: đang lật thẻ hoặc xem tổng kết -> quay về màn hình cấu hình
  useBackHandler(
    phase !== 'setup',
    () => {
      setPhase('setup');
    },
    50,
  );

  useEffect(() => {
    if (!decks || decks.length === 0) return;
    if (initialDeckId) {
      setUseWholeLibrary(false);
      setOnlyDueSrs(false);
      setSelectedDeckIds([initialDeckId]);
      setPhase('setup');
      onClearInitialDeck?.();
      return;
    }
    setSelectedDeckIds((prev) => {
      const valid = prev.filter((id) => decks.some((d) => d.id === id));
      return valid.length > 0 ? valid : [decks[0].id];
    });
  }, [decks, initialDeckId, onClearInitialDeck]);

  const deckCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of allVocabs ?? []) {
      for (const dId of getVocabDeckIds(v)) {
        map.set(dId, (map.get(dId) ?? 0) + 1);
      }
    }
    return map;
  }, [allVocabs]);

  const baseSelectedVocabs = useMemo(() => {
    if (!allVocabs) return [];
    if (useWholeLibrary) return allVocabs;
    if (selectedDeckIds.length === 0) return [];
    const idSet = new Set(selectedDeckIds);
    return allVocabs.filter((v) => getVocabDeckIds(v).some((id) => idSet.has(id)));
  }, [allVocabs, selectedDeckIds, useWholeLibrary]);

  const dueSrsCount = useMemo(() => {
    const now = Date.now();
    return baseSelectedVocabs.filter((v) => isVocabDueForSrs(v, now)).length;
  }, [baseSelectedVocabs]);

  const selectedPoolVocabs = useMemo(() => {
    if (!onlyDueSrs) return baseSelectedVocabs;
    const now = Date.now();
    return baseSelectedVocabs.filter((v) => isVocabDueForSrs(v, now));
  }, [baseSelectedVocabs, onlyDueSrs]);

  const toggleDeck = (deckId: string) => {
    setUseWholeLibrary(false);
    setSelectedDeckIds((prev) =>
      prev.includes(deckId) ? prev.filter((id) => id !== deckId) : [...prev, deckId],
    );
  };

  const startSession = useCallback(
    (onlyForgottenVocabs?: VocabItem[]) => {
      const sourcePool = onlyForgottenVocabs ?? selectedPoolVocabs;
      if (sourcePool.length === 0) return;

      const generated = generateFlashcards(
        sourcePool,
        {
          mode,
          shuffleCards,
          cardCount: onlyForgottenVocabs ? 'all' : cardCount,
          onlyForgottenVocabs,
        },
        lastOrderRef.current,
      );

      if (generated.length === 0) return;

      lastOrderRef.current = generated.map((c) => c.vocab.id);
      setCards(generated);
      setCurrentIndex(0);
      setFlipped(false);
      setShowRadicalHint(false);
      setRecords([]);
      setSessionResult(null);
      startedAtRef.current = Date.now();
      setPhase('studying');
    },
    [selectedPoolVocabs, mode, shuffleCards, cardCount],
  );

  const currentCard = cards[currentIndex] ?? null;

  // Tự động phát âm khi bật tùy chọn autoSpeak
  useEffect(() => {
    if (!autoSpeak || phase !== 'studying' || !currentCard) return;
    if (!flipped && currentCard.frontAllowAudio) {
      audioProvider.speak(currentCard.vocab.hanzi);
    } else if (flipped && !currentCard.frontAllowAudio) {
      audioProvider.speak(currentCard.vocab.hanzi);
    }
  }, [autoSpeak, phase, currentCard, flipped]);

  const handleRateCard = useCallback(
    (known: boolean) => {
      if (!currentCard) return;

      const newRecord: FlashcardReviewRecord = {
        cardId: currentCard.id,
        vocabId: currentCard.vocab.id,
        known,
        reviewedAt: Date.now(),
      };

      const nextRecords = [...records.filter((r) => r.cardId !== currentCard.id), newRecord];
      setRecords(nextRecords);
      void vocabRepository.recordReviewResult(currentCard.vocab.id, known);

      if (currentIndex + 1 < cards.length) {
        setCurrentIndex((i) => i + 1);
        setFlipped(false);
        setShowRadicalHint(false);
      } else {
        const knownCount = nextRecords.filter((r) => r.known).length;
        const total = cards.length;
        const forgottenIds = new Set(nextRecords.filter((r) => !r.known).map((r) => r.vocabId));
        const forgottenVocabs = cards
          .map((c) => c.vocab)
          .filter(
            (v, idx, arr) =>
              forgottenIds.has(v.id) && arr.findIndex((x) => x.id === v.id) === idx,
          );

        setSessionResult({
          total,
          known: knownCount,
          forgotten: total - knownCount,
          accuracy: total > 0 ? Math.round((knownCount / total) * 100) : 0,
          durationMs: Date.now() - startedAtRef.current,
          records: nextRecords,
          forgottenVocabs,
        });
        setPhase('summary');
      }
    },
    [currentCard, records, currentIndex, cards],
  );

  const handlePreviousCard = useCallback(() => {
    if (currentIndex <= 0) return;
    setCurrentIndex((i) => i - 1);
    setFlipped(false);
    setShowRadicalHint(false);
  }, [currentIndex]);

  // Phím tắt PC trong lúc học Flashcard
  useEffect(() => {
    if (phase !== 'studying' || !currentCard) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && (e.key === '1' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        handleRateCard(false);
      } else if (flipped && (e.key === '2' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleRateCard(true);
      } else if (e.key.toLowerCase() === 'w' && (flipped || currentCard.frontFormat === 'hanzi')) {
        e.preventDefault();
        onInspectHanzi({
          hanzi: currentCard.vocab.hanzi,
          pinyin: currentCard.vocab.pinyin,
          meaning: currentCard.vocab.meaning,
        });
      } else if (e.key.toLowerCase() === 'a' && (flipped || currentCard.frontAllowAudio)) {
        e.preventDefault();
        audioProvider.speak(currentCard.vocab.hanzi);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, currentCard, flipped, handleRateCard, onInspectHanzi]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!flipped || !touchStartRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) >= 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) {
        handleRateCard(true);
      } else {
        handleRateCard(false);
      }
    }
  };

  // ==================== PHASE 1: CẤU HÌNH FLASHCARD ====================
  if (phase === 'setup') {
    const canStart = selectedPoolVocabs.length >= 1;
    const countOptions: Array<number | 'all'> = ['all', 10, 20, 30].filter(
      (c) => c === 'all' || (typeof c === 'number' && c < selectedPoolVocabs.length),
    ) as Array<number | 'all'>;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Lật thẻ Flashcard học chữ Hán
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Luyện nhớ mặt chữ Hán, Pinyin và Nghĩa theo 11 chiều linh hoạt (kèm chế độ{' '}
            <strong>Pinyin + Nghĩa → Hán</strong>) và theo dõi tiến độ ôn tập SRS.
          </p>
        </div>

        {/* Bước 1: Chọn nguồn từ vựng */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">1. Chọn nguồn từ vựng</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUseWholeLibrary((v) => !v)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  useWholeLibrary
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-200 hover:text-sky-700'
                }`}
              >
                Toàn bộ Kho ({allVocabs?.length ?? 0} từ)
              </button>
              <button
                type="button"
                onClick={() => setOnlyDueSrs((v) => !v)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  onlyDueSrs
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-200 hover:text-sky-700'
                }`}
                title="Chỉ lọc những từ chưa thuộc vững (streak < 2) hoặc đã tới hạn ôn lại SRS"
              >
                Chỉ từ cần ôn SRS ({dueSrsCount})
              </button>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                Đã chọn: {selectedPoolVocabs.length} thẻ
              </span>
            </div>
          </div>

          {decks === undefined ? (
            <p className="text-sm text-slate-400">Đang tải danh sách bộ từ...</p>
          ) : decks.length === 0 ? (
            <p className="text-sm text-slate-500">
              Chưa có bộ từ nào. Bạn có thể chọn "Toàn bộ Kho" ở trên hoặc sang mục "Bộ từ" để tạo mới.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {decks.map((deck) => {
                const count = deckCountMap.get(deck.id) ?? 0;
                const active = !useWholeLibrary && selectedDeckIds.includes(deck.id);
                return (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => toggleDeck(deck.id)}
                    className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-sky-500 bg-sky-50/60 ring-1 ring-sky-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: deck.color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{deck.name}</p>
                        <p className="text-xs text-slate-500">{count} từ vựng</p>
                      </div>
                    </div>
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        active
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Bước 2: Chọn kiểu mặt trước → mặt sau */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">
              2. Chọn kiểu thẻ (Mặt trước → Mặt sau)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FLASHCARD_DIRECTION_MODES.map((m) => {
              const active = mode === m.id;
              const isHighlighted = Boolean(m.badge);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500'
                      : isHighlighted
                        ? 'border-sky-200 bg-sky-50/30 hover:border-sky-300'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{m.shortLabel}</span>
                    {m.badge && (
                      <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                        {m.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bước 3: Tùy chọn lật thẻ */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">3. Tùy chọn lật thẻ</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={shuffleCards}
                onChange={(e) => setShuffleCards(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800">Đảo thứ tự thẻ ngẫu nhiên</p>
                <p className="text-xs text-slate-500">
                  Tránh học vẹt theo thứ tự danh sách, không lặp lại vòng trước
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Tự động đọc phát âm tiếng Trung
                </p>
                <p className="text-xs text-slate-500">
                  Tự phát âm khi mở thẻ có Hán/Pinyin, hoặc khi lật thẻ bắt đầu bằng Nghĩa
                </p>
              </div>
            </label>
          </div>

          {countOptions.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Số thẻ muốn học:</span>
              {countOptions.map((c) => (
                <button
                  key={String(c)}
                  type="button"
                  onClick={() => setCardCount(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    cardCount === c
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {c === 'all' ? `Tất cả (${selectedPoolVocabs.length} thẻ)` : `${c} thẻ`}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="text-sm font-bold text-slate-900">
              {canStart
                ? `Sẵn sàng luyện ${
                    cardCount === 'all'
                      ? selectedPoolVocabs.length
                      : Math.min(cardCount, selectedPoolVocabs.length)
                  } thẻ Flashcard!`
                : onlyDueSrs && baseSelectedVocabs.length > 0
                  ? 'Tất cả từ đã thuộc vững — tắt lọc "Chỉ từ cần ôn SRS" để học lại toàn bộ.'
                  : 'Cần chọn ít nhất 1 từ vựng để bắt đầu lật thẻ'}
            </p>
            <p className="text-xs text-slate-500">
              Mẹo PC: Space để lật thẻ · 1 / ← (Chưa thuộc) · 2 / → (Đã thuộc) · W xem nét viết · A nghe đọc.
            </p>
          </div>

          <button
            type="button"
            disabled={!canStart}
            onClick={() => startSession()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current" />
            Bắt đầu lật thẻ
          </button>
        </div>
      </div>
    );
  }

  // ==================== PHASE 2: ĐANG HỌC FLASHCARD ====================
  if (phase === 'studying' && currentCard) {
    const progressPct = Math.round(((currentIndex + (flipped ? 0.5 : 0)) / cards.length) * 100);
    const knownSoFar = records.filter((r) => r.known).length;
    const forgottenSoFar = records.length - knownSoFar;
    const directionLabel = `${formatFaceLabel(currentCard.frontFormat)} → ${formatFaceLabel(currentCard.backFormat)}`;
    const canShowRadicalHintOnFront =
      currentCard.backFormat === 'hanzi' ||
      currentCard.backFormat === 'hanzi_meaning' ||
      currentCard.backFormat === 'hanzi_pinyin';
    const frontHints = canShowRadicalHintOnFront
      ? buildFlashcardRadicalHint(currentCard.vocab.hanzi)
      : [];
    const backDecompositions = Array.from(new Set(extractHanziChars(currentCard.vocab.hanzi)))
      .map((ch) => ({
        char: ch,
        info: decomposeHanziChar(ch),
        mnemonic: getCharMnemonic(ch),
      }))
      .filter((x) => x.info !== null || Boolean(x.mnemonic));

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
            Thoát
          </button>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-slate-600">
              Thẻ {currentIndex + 1} / {cards.length}
            </span>
            <span className="text-emerald-600">✓ {knownSoFar}</span>
            <span className="text-rose-600">↻ {forgottenSoFar}</span>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-sky-600 transition-all duration-300"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>

        {/* Thẻ lật 3D — key theo currentCard.id để chuyển thẻ mới không bị lóe mặt sau */}
        <div
          key={currentCard.id}
          className="flashcard-perspective"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            role="button"
            tabIndex={0}
            aria-label={flipped ? 'Lật lại mặt trước' : 'Lật xem mặt sau'}
            onClick={() => setFlipped((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((v) => !v);
              }
            }}
            className={`flashcard-inner cursor-pointer select-none ${flipped ? 'is-flipped' : ''}`}
          >
            {/* MẶT TRƯỚC */}
            <div
              className={`flashcard-face flex min-h-[300px] flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-sm transition hover:border-sky-200 sm:min-h-[330px] sm:p-8 ${
                flipped ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                  <Shuffle className="h-3 w-3 text-sky-600" />
                  {directionLabel}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                  Mặt trước
                </span>
              </div>

              <div className="my-6 flex flex-col items-center justify-center gap-4">
                {renderCardFaceContent(currentCard.vocab, currentCard.frontFormat)}

                <div
                  className="flex flex-wrap items-center justify-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {currentCard.frontAllowAudio && (
                    <SpeakButton
                      text={currentCard.vocab.hanzi}
                      label="Nghe phát âm"
                      showRateControl
                    />
                  )}
                  {canShowRadicalHintOnFront && frontHints.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowRadicalHint((v) => !v)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                        showRadicalHint
                          ? 'border-sky-500 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700'
                      }`}
                    >
                      <Puzzle className="h-3.5 w-3.5" />
                      {showRadicalHint ? 'Ẩn gợi ý bộ thủ' : 'Gợi ý bộ thủ'}
                    </button>
                  )}
                </div>

                {/* Hộp Gợi ý bộ thủ không lộ mặt chữ Hán (chỉ hiện khi bấm nút) */}
                {canShowRadicalHintOnFront && showRadicalHint && frontHints.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md space-y-1.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 p-3 text-left text-xs"
                  >
                    <p className="flex items-center gap-1 font-bold text-sky-800">
                      <Lightbulb className="h-3.5 w-3.5 text-sky-600" />
                      Gợi ý cấu tạo bộ thủ (tự ráp ra chữ Hán):
                    </p>
                    {frontHints.map((hint) => (
                      <div key={hint.charIndex} className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-500">
                          Chữ {hint.charIndex} ({hint.layoutLabel}):
                        </span>
                        {hint.parts.length > 0 ? (
                          hint.parts.map((part, pIdx) => (
                            <span
                              key={`${part.symbol}-${pIdx}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2 py-0.5 text-slate-800"
                            >
                              <span className="font-hanzi text-sm font-bold">{part.symbol}</span>
                              {part.meaning && (
                                <span className="text-[11px] text-slate-500">({part.meaning})</span>
                              )}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-600">{hint.fallbackNote}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400">
                <RotateCw className="h-3.5 w-3.5" />
                Chạm vào thẻ hoặc nhấn Space để lật xem đáp án
              </div>
            </div>

            {/* MẶT SAU */}
            <div
              className={`flashcard-face flashcard-face-back flex min-h-[300px] flex-col justify-between rounded-3xl border-2 border-sky-200 bg-white p-6 text-center shadow-sm sm:min-h-[330px] sm:p-8 ${
                flipped ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                  {directionLabel}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  Mặt sau · Đáp án
                </span>
              </div>

              <div className="my-5 space-y-4">
                {/* Đáp án trọng tâm của mặt sau */}
                <div className="flex flex-col items-center justify-center">
                  {renderCardFaceContent(currentCard.vocab, currentCard.backFormat)}
                </div>

                {/* Thông tin đầy đủ Hán - Pinyin - Loại từ - Nghĩa */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-2.5 text-sm">
                  <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
                    <span className="font-hanzi text-lg font-bold text-slate-900">
                      {currentCard.vocab.hanzi}
                    </span>
                    <span className="font-semibold text-sky-700">{currentCard.vocab.pinyin}</span>
                    {currentCard.vocab.meta.partOfSpeech && (
                      <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                        {currentCard.vocab.meta.partOfSpeech}
                      </span>
                    )}
                    <span className="text-slate-700">— {currentCard.vocab.meaning}</span>
                  </div>
                  {currentCard.vocab.meta.notes && (
                    <p className="mt-1 text-xs text-slate-500">
                      Ghi chú: {currentCard.vocab.meta.notes}
                    </p>
                  )}
                </div>

                {/* Nút Nghe phát âm + Xem cách viết */}
                <div
                  className="flex flex-wrap items-center justify-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <SpeakButton
                    text={currentCard.vocab.hanzi}
                    label="Nghe phát âm"
                    showRateControl
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onInspectHanzi({
                        hanzi: currentCard.vocab.hanzi,
                        pinyin: currentCard.vocab.pinyin,
                        meaning: currentCard.vocab.meaning,
                      })
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    Xem cách viết (W)
                  </button>
                </div>

                {/* Khối Chiết tự nhanh & Mẹo nhớ cá nhân trên mặt sau */}
                {backDecompositions.length > 0 && (
                  <div
                    className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                      <Puzzle className="h-3.5 w-3.5 text-sky-600" />
                      Chiết tự nhanh
                    </p>
                    <div className="space-y-1">
                      {backDecompositions.map(({ char, info, mnemonic }) => (
                        <div key={char} className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-hanzi text-base font-bold text-slate-900">
                              {char}
                            </span>
                            {info && info.parts.length > 0 ? (
                              <>
                                <span className="text-slate-400">=</span>
                                {info.parts.map((p, idx) => (
                                  <span
                                    key={`${p.symbol}-${idx}`}
                                    className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[11px] text-slate-700 ring-1 ring-slate-200"
                                  >
                                    <span className="font-hanzi font-bold">{p.symbol}</span>
                                    {p.meaning && (
                                      <span className="text-slate-500">({p.meaning})</span>
                                    )}
                                  </span>
                                ))}
                                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                                  {info.etymologyLabel}
                                </span>
                              </>
                            ) : (
                              info?.explanationVi && (
                                <span className="text-slate-600">{info.explanationVi}</span>
                              )
                            )}
                          </div>
                          {mnemonic && (
                            <p className="flex items-center gap-1 pl-5 text-[11px] font-medium text-sky-800">
                              <Lightbulb className="h-3 w-3 shrink-0 text-sky-600" />
                              {mnemonic}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Khối Câu ví dụ kèm nút nghe */}
                {currentCard.vocab.meta.example && (
                  <div
                    className="rounded-xl border border-sky-100 bg-sky-50/50 p-3 text-left"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[11px] font-bold tracking-wide text-sky-700 uppercase">
                          Câu ví dụ
                        </p>
                        <p className="font-hanzi text-base font-semibold text-slate-900">
                          {currentCard.vocab.meta.example}
                        </p>
                        <p className="text-xs font-medium text-sky-700">
                          {currentCard.vocab.meta.examplePinyin ||
                            autoGeneratePinyin(currentCard.vocab.meta.example)}
                        </p>
                        {currentCard.vocab.meta.exampleMeaning && (
                          <p className="text-xs text-slate-600">
                            {currentCard.vocab.meta.exampleMeaning}
                          </p>
                        )}
                      </div>
                      <SpeakButton text={currentCard.vocab.meta.example} className="shrink-0" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400">
                <RotateCw className="h-3.5 w-3.5" />
                Chạm để lật lại mặt trước · Vuốt trái (Chưa thuộc) / phải (Đã thuộc)
              </div>
            </div>
          </div>
        </div>

        {/* Thanh điều khiển lật / đánh giá */}
        {!flipped ? (
          <div className="flex items-center gap-2.5">
            {currentIndex > 0 && (
              <button
                type="button"
                onClick={handlePreviousCard}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                title="Quay lại thẻ trước"
              >
                <ArrowLeft className="h-4 w-4" />
                Trước
              </button>
            )}
            <button
              type="button"
              onClick={() => setFlipped(true)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.99]"
            >
              <RotateCw className="h-4 w-4" />
              Lật xem đáp án (Space)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleRateCard(false)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-bold text-rose-700 transition hover:bg-rose-100 active:scale-[0.99]"
            >
              <XCircle className="h-5 w-5" />
              <span>Chưa thuộc</span>
              <span className="hidden text-xs font-semibold opacity-70 sm:inline">(1 / ←)</span>
            </button>
            <button
              type="button"
              onClick={() => handleRateCard(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>Đã thuộc</span>
              <span className="hidden text-xs font-semibold opacity-80 sm:inline">(2 / →)</span>
            </button>
          </div>
        )}

        {/* Mẹo nhỏ trên PC khi đang học */}
        <div className="hidden items-center justify-center gap-4 text-[11px] text-slate-400 sm:flex">
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-3 w-3" /> Phím A: Nghe đọc
          </span>
          <span>Phím Space: Lật thẻ</span>
          <span>Phím W: Xem nét chữ</span>
        </div>
      </div>
    );
  }

  // ==================== PHASE 3: TỔNG KẾT PHIÊN LẬT THẺ ====================
  if (phase === 'summary' && sessionResult) {
    const seconds = Math.max(1, Math.round(sessionResult.durationMs / 1000));
    const minutesStr =
      seconds >= 60 ? `${Math.floor(seconds / 60)} phút ${seconds % 60} giây` : `${seconds} giây`;

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
            <Trophy className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Hoàn thành phiên lật thẻ!
          </h1>
          <p className="mt-1 text-sm text-slate-500">Thời gian ôn luyện: {minutesStr}</p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-emerald-50 p-3.5">
              <p className="text-2xl font-extrabold text-emerald-700">{sessionResult.known}</p>
              <p className="text-xs font-medium text-emerald-700/80">Đã thuộc</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3.5">
              <p className="text-2xl font-extrabold text-rose-700">{sessionResult.forgotten}</p>
              <p className="text-xs font-medium text-rose-700/80">Chưa thuộc</p>
            </div>
            <div className="rounded-2xl bg-sky-50 p-3.5">
              <p className="text-2xl font-extrabold text-sky-700">{sessionResult.accuracy}%</p>
              <p className="text-xs font-medium text-sky-700/80">Tỷ lệ thuộc</p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {sessionResult.forgottenVocabs.length > 0 && (
              <button
                type="button"
                onClick={() => startSession(sessionResult.forgottenVocabs)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700"
              >
                <RotateCcw className="h-4 w-4" />
                Lật lại {sessionResult.forgottenVocabs.length} thẻ chưa thuộc
              </button>
            )}
            <button
              type="button"
              onClick={() => startSession()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-900"
            >
              <Shuffle className="h-4 w-4" />
              Học lại (Đảo thẻ mới)
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Đổi cấu hình
            </button>
          </div>
        </div>

        {sessionResult.forgottenVocabs.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Danh sách từ chưa thuộc cần ôn lại ({sessionResult.forgottenVocabs.length} từ)
            </h2>
            <div className="divide-y divide-slate-100">
              {sessionResult.forgottenVocabs.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-hanzi text-xl font-bold text-slate-900">{v.hanzi}</span>
                      <span className="text-sm font-semibold text-sky-700">{v.pinyin}</span>
                      {v.meta.partOfSpeech && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {v.meta.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">{v.meaning}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <SpeakButton text={v.hanzi} />
                    <button
                      type="button"
                      onClick={() =>
                        onInspectHanzi({ hanzi: v.hanzi, pinyin: v.pinyin, meaning: v.meaning })
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      Viết
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
