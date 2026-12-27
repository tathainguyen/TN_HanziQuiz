import {
  ArrowRight,
  Check,
  CheckCircle2,
  PenTool,
  Play,
  RotateCcw,
  Settings2,
  Shuffle,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  QUIZ_DIRECTION_MODES,
  type AnswerFormat,
  type QuizAnswerRecord,
  type QuizDirectionMode,
  type QuizOption,
  type QuizQuestion,
  type QuizSessionResult,
} from '../../core/models/quiz';
import { getVocabDeckIds, type VocabItem } from '../../core/models/vocab';
import { useBackHandler } from '../../core/navigation/backNavigation';
import { autoGeneratePinyin } from '../../core/utils/chinese';
import { db } from '../../services/storage/db';
import { vocabRepository } from '../../services/storage/indexedDbRepository';
import { SpeakButton } from '../../shared/components/SpeakButton';
import { generateQuizQuestions } from './engine/quizEngine';

interface QuizViewProps {
  initialDeckId?: string | null;
  onClearInitialDeck?: () => void;
  onInspectHanzi: (word: { hanzi: string; pinyin?: string; meaning?: string }) => void;
}

type QuizPhase = 'setup' | 'playing' | 'summary';

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;

function renderOptionContent(option: QuizOption, format: AnswerFormat, revealMeaning: boolean) {
  switch (format) {
    case 'hanzi':
      return <span className="font-hanzi text-2xl font-bold text-slate-900">{option.hanzi}</span>;
    case 'pinyin':
      return <span className="text-lg font-bold text-sky-700">{option.pinyin}</span>;
    case 'meaning':
      return <span className="text-base font-semibold text-slate-800">{option.meaning}</span>;
    case 'pinyin_meaning':
      return (
        <div className="flex flex-col text-left">
          <span className="text-base font-bold text-sky-700">{option.pinyin}</span>
          {revealMeaning && (
            <span className="mt-0.5 text-sm font-medium text-slate-600">{option.meaning}</span>
          )}
        </div>
      );
    case 'hanzi_pinyin':
      return (
        <div className="flex flex-col text-left">
          <span className="font-hanzi text-xl font-bold text-slate-900">{option.hanzi}</span>
          <span className="mt-0.5 text-sm font-semibold text-sky-700">{option.pinyin}</span>
        </div>
      );
    case 'hanzi_meaning':
      return (
        <div className="flex flex-col text-left">
          <span className="font-hanzi text-xl font-bold text-slate-900">{option.hanzi}</span>
          {revealMeaning && (
            <span className="mt-0.5 text-sm font-medium text-slate-600">{option.meaning}</span>
          )}
        </div>
      );
  }
}

function getPromptBadgeLabel(
  question: QuizQuestion,
  hideAnswerMeaningUntilAnswered: boolean,
): string {
  const promptMap = { hanzi: 'Chữ Hán', pinyin: 'Pinyin', meaning: 'Nghĩa Việt' } as const;
  if (hideAnswerMeaningUntilAnswered && question.answerFormat === 'pinyin_meaning') {
    return `${promptMap[question.promptField]} → Pinyin (+ Nghĩa sau khi chọn)`;
  }
  if (hideAnswerMeaningUntilAnswered && question.answerFormat === 'hanzi_meaning') {
    return `${promptMap[question.promptField]} → Chữ Hán (+ Nghĩa sau khi chọn)`;
  }
  const answerMap: Record<AnswerFormat, string> = {
    hanzi: 'Chữ Hán',
    pinyin: 'Pinyin',
    meaning: 'Nghĩa Việt',
    pinyin_meaning: 'Pinyin + Nghĩa',
    hanzi_pinyin: 'Chữ Hán + Pinyin',
    hanzi_meaning: 'Chữ Hán + Nghĩa',
  };
  return `${promptMap[question.promptField]} → ${answerMap[question.answerFormat]}`;
}

export function QuizView({
  initialDeckId,
  onClearInitialDeck,
  onInspectHanzi,
}: QuizViewProps) {
  const decks = useLiveQuery(async () => {
    const list = await db.decks.orderBy('createdAt').reverse().toArray();
    return list.filter((d) => !d.deletedAt);
  }, []);

  const allVocabs = useLiveQuery(async () => {
    const list = await db.vocabs.toArray();
    return list.filter((v) => !v.deletedAt);
  }, []);

  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [useWholeLibrary, setUseWholeLibrary] = useState(false);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [mode, setMode] = useState<QuizDirectionMode>('mixed');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [smartDistractors, setSmartDistractors] = useState(true);
  const [hideAnswerMeaningUntilAnswered, setHideAnswerMeaningUntilAnswered] = useState(false);
  const [questionCount, setQuestionCount] = useState<number | 'all'>('all');

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [records, setRecords] = useState<QuizAnswerRecord[]>([]);
  const [sessionResult, setSessionResult] = useState<QuizSessionResult | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const lastOrderRef = useRef<string[]>([]);

  // Nút Quay lại trên Android / Mobile: đang làm bài hoặc xem tổng kết -> quay về màn hình cấu hình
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

  const selectedPoolVocabs = useMemo(() => {
    if (!allVocabs) return [];
    if (useWholeLibrary) return allVocabs;
    if (selectedDeckIds.length === 0) return [];
    const idSet = new Set(selectedDeckIds);
    return allVocabs.filter((v) => getVocabDeckIds(v).some((id) => idSet.has(id)));
  }, [allVocabs, selectedDeckIds, useWholeLibrary]);

  const toggleDeck = (deckId: string) => {
    setUseWholeLibrary(false);
    setSelectedDeckIds((prev) =>
      prev.includes(deckId) ? prev.filter((id) => id !== deckId) : [...prev, deckId],
    );
  };

  const startQuiz = useCallback(
    (onlyWrongVocabs?: VocabItem[]) => {
      if (selectedPoolVocabs.length < 2) return;
      const generated = generateQuizQuestions(
        selectedPoolVocabs,
        {
          deckIds: selectedDeckIds,
          mode,
          shuffleQuestions,
          shuffleOptions,
          smartDistractors,
          hideAnswerMeaningUntilAnswered,
          questionCount: onlyWrongVocabs ? 'all' : questionCount,
          onlyWrongVocabs,
        },
        lastOrderRef.current,
      );

      if (generated.length === 0) return;

      lastOrderRef.current = generated.map((q) => q.vocab.id);
      setQuestions(generated);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setRecords([]);
      setSessionResult(null);
      startedAtRef.current = Date.now();
      setPhase('playing');
    },
    [
      selectedPoolVocabs,
      selectedDeckIds,
      mode,
      shuffleQuestions,
      shuffleOptions,
      smartDistractors,
      hideAnswerMeaningUntilAnswered,
      questionCount,
    ],
  );

  const currentQuestion = questions[currentIndex] ?? null;

  const handleSelectOption = useCallback(
    async (option: QuizOption) => {
      if (!currentQuestion || selectedOptionId !== null) return;
      setSelectedOptionId(option.id);

      const record: QuizAnswerRecord = {
        questionId: currentQuestion.id,
        vocabId: currentQuestion.vocab.id,
        selectedOptionId: option.id,
        isCorrect: option.isCorrect,
        answeredAt: Date.now(),
      };

      setRecords((prev) => [...prev, record]);
      void vocabRepository.recordReviewResult(currentQuestion.vocab.id, option.isCorrect);
    },
    [currentQuestion, selectedOptionId],
  );

  const handleNext = useCallback(() => {
    if (!currentQuestion || selectedOptionId === null) return;

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOptionId(null);
    } else {
      const correctCount = records.filter((r) => r.isCorrect).length;
      const total = questions.length;
      const wrongIds = new Set(records.filter((r) => !r.isCorrect).map((r) => r.vocabId));
      const wrongVocabs = questions
        .map((q) => q.vocab)
        .filter((v, idx, arr) => wrongIds.has(v.id) && arr.findIndex((x) => x.id === v.id) === idx);

      setSessionResult({
        total,
        correct: correctCount,
        wrong: total - correctCount,
        accuracy: total > 0 ? Math.round((correctCount / total) * 100) : 0,
        durationMs: Date.now() - startedAtRef.current,
        records,
        wrongVocabs,
      });
      setPhase('summary');
    }
  }, [currentQuestion, selectedOptionId, currentIndex, questions, records]);

  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (selectedOptionId === null) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && currentQuestion.options[idx]) {
          e.preventDefault();
          void handleSelectOption(currentQuestion.options[idx]);
        }
      } else {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNext();
        } else if (e.key.toLowerCase() === 'w') {
          e.preventDefault();
          onInspectHanzi({
            hanzi: currentQuestion.vocab.hanzi,
            pinyin: currentQuestion.vocab.pinyin,
            meaning: currentQuestion.vocab.meaning,
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, currentQuestion, selectedOptionId, handleSelectOption, handleNext, onInspectHanzi]);

  // ==================== PHASE 1: CẤU HÌNH BÀI TRẮC NGHIỆM ====================
  if (phase === 'setup') {
    const canStart = selectedPoolVocabs.length >= 2;
    const countOptions: Array<number | 'all'> = ['all', 10, 20, 30].filter(
      (c) => c === 'all' || (typeof c === 'number' && c < selectedPoolVocabs.length),
    ) as Array<number | 'all'>;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Luyện trắc nghiệm từ vựng
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Tự do chọn chiều hỏi – đáp (Hán / Pinyin / Nghĩa) và đảo ngẫu nhiên thứ tự để không học vẹt.
          </p>
        </div>

        {/* Bước 1: Chọn nguồn từ vựng (Kho hoặc Bộ từ) */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">1. Chọn nguồn từ vựng</h2>
            <div className="flex items-center gap-2">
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
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                Đã chọn: {selectedPoolVocabs.length} từ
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

        {/* Bước 2: Chọn chiều hỏi - đáp */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">2. Chọn kiểu câu hỏi & đáp án</h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {QUIZ_DIRECTION_MODES.map((m) => {
              const active = mode === m.id;
              const isMixed = m.id === 'mixed';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500'
                      : isMixed
                        ? 'border-sky-200 bg-sky-50/30 hover:border-sky-300'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{m.shortLabel}</span>
                    {isMixed && (
                      <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                        Đề xuất
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bước 3: Chống học vẹt & Tùy chọn đảo */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">3. Đảo lộn thứ tự & Độ khó</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800">Đảo thứ tự câu hỏi</p>
                <p className="text-xs text-slate-500">Không lặp theo thứ tự danh sách 1 → 20</p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800">Đảo vị trí A/B/C/D</p>
                <p className="text-xs text-slate-500">Tránh nhớ máy móc vị trí đáp án</p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={smartDistractors}
                onChange={(e) => setSmartDistractors(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800">Đáp án nhiễu thông minh</p>
                <p className="text-xs text-slate-500">Ưu tiên ghép từ cùng số chữ Hán</p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={hideAnswerMeaningUntilAnswered}
                onChange={(e) => setHideAnswerMeaningUntilAnswered(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-600"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Chỉ hiện nghĩa đáp án sau khi chọn
                </p>
                <p className="text-xs text-slate-500">
                  Ẩn nghĩa trước khi trả lời với kiểu Hán → Pinyin + Nghĩa &amp; Pinyin → Hán + Nghĩa (các kiểu khác giữ nguyên)
                </p>
              </div>
            </label>
          </div>

          {countOptions.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Số câu muốn làm:</span>
              {countOptions.map((c) => (
                <button
                  key={String(c)}
                  type="button"
                  onClick={() => setQuestionCount(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    questionCount === c
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {c === 'all' ? `Tất cả (${selectedPoolVocabs.length} câu)` : `${c} câu`}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="text-sm font-bold text-slate-900">
              {canStart
                ? `Sẵn sàng tạo ${
                    questionCount === 'all'
                      ? selectedPoolVocabs.length
                      : Math.min(questionCount, selectedPoolVocabs.length)
                  } câu trắc nghiệm!`
                : 'Cần chọn bộ từ có ít nhất 2 từ vựng (tốt nhất từ 4 từ trở lên)'}
            </p>
            <p className="text-xs text-slate-500">
              Mẹo PC: Dùng phím 1, 2, 3, 4 để chọn nhanh, Enter để sang câu tiếp theo, W để xem nét chữ.
            </p>
          </div>

          <button
            type="button"
            disabled={!canStart}
            onClick={() => startQuiz()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current" />
            Bắt đầu làm bài
          </button>
        </div>
      </div>
    );
  }

  // ==================== PHASE 2: ĐANG LÀM BÀI TRẮC NGHIỆM ====================
  if (phase === 'playing' && currentQuestion) {
    const answered = selectedOptionId !== null;
    const progressPct = Math.round(((currentIndex + (answered ? 1 : 0)) / questions.length) * 100);
    const correctSoFar = records.filter((r) => r.isCorrect).length;
    const wrongSoFar = records.length - correctSoFar;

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
              Câu {currentIndex + 1} / {questions.length}
            </span>
            <span className="text-emerald-600">✓ {correctSoFar}</span>
            <span className="text-rose-600">✗ {wrongSoFar}</span>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-sky-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
            <Shuffle className="h-3 w-3 text-sky-600" />
            {getPromptBadgeLabel(currentQuestion, hideAnswerMeaningUntilAnswered)}
          </span>

          <div className="mt-6 mb-4 flex min-h-[84px] flex-col items-center justify-center">
            {currentQuestion.promptField === 'hanzi' && (
              <p className="font-hanzi text-5xl font-bold tracking-wide text-slate-900 sm:text-6xl">
                {currentQuestion.vocab.hanzi}
              </p>
            )}
            {currentQuestion.promptField === 'pinyin' && (
              <p className="text-3xl font-extrabold text-sky-700 sm:text-4xl">
                {currentQuestion.vocab.pinyin}
              </p>
            )}
            {currentQuestion.promptField === 'meaning' && (
              <p className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {currentQuestion.vocab.meaning}
              </p>
            )}
          </div>

          <div className="flex items-center justify-center gap-2">
            {(currentQuestion.promptField === 'hanzi' ||
              currentQuestion.promptField === 'pinyin' ||
              answered) && (
              <SpeakButton text={currentQuestion.vocab.hanzi} label="Nghe phát âm" showRateControl />
            )}
            {answered && (
              <button
                type="button"
                onClick={() =>
                  onInspectHanzi({
                    hanzi: currentQuestion.vocab.hanzi,
                    pinyin: currentQuestion.vocab.pinyin,
                    meaning: currentQuestion.vocab.meaning,
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                <PenTool className="h-3.5 w-3.5" />
                Xem cách viết (W)
              </button>
            )}
          </div>
        </div>

        {/* 4 Đáp án trắc nghiệm — chỉ giữ xanh ngọc cho Đúng và đỏ hoa hồng dịu cho Sai */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            let stateClasses =
              'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40 active:scale-[0.99]';

            if (answered) {
              if (option.isCorrect) {
                stateClasses = 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-500';
              } else if (isSelected && !option.isCorrect) {
                stateClasses = 'border-rose-400 bg-rose-50/80 ring-1 ring-rose-400';
              } else {
                stateClasses = 'border-slate-200 bg-slate-50/70 opacity-60';
              }
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={answered}
                onClick={() => handleSelectOption(option)}
                className={`flex min-h-[76px] items-center gap-3.5 rounded-2xl border p-4 text-left transition ${stateClasses}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                    answered && option.isCorrect
                      ? 'bg-emerald-600 text-white'
                      : answered && isSelected && !option.isCorrect
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {OPTION_KEYS[idx] ?? idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  {renderOptionContent(
                    option,
                    currentQuestion.answerFormat,
                    !hideAnswerMeaningUntilAnswered || answered,
                  )}
                </div>

                {answered && option.isCorrect && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                {answered && isSelected && !option.isCorrect && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-0.5 text-sm">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-hanzi text-xl font-bold text-slate-900">
                    {currentQuestion.vocab.hanzi}
                  </span>
                  <span className="font-semibold text-sky-700">{currentQuestion.vocab.pinyin}</span>
                  {currentQuestion.vocab.meta.partOfSpeech && (
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {currentQuestion.vocab.meta.partOfSpeech}
                    </span>
                  )}
                  <span className="text-slate-700">— {currentQuestion.vocab.meaning}</span>
                </div>
                {currentQuestion.vocab.meta.notes && (
                  <p className="text-xs text-slate-500">
                    Ghi chú: {currentQuestion.vocab.meta.notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-700"
              >
                {currentIndex + 1 < questions.length ? 'Câu tiếp theo' : 'Xem kết quả'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {currentQuestion.vocab.meta.example && (
              <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-[11px] font-bold tracking-wide text-sky-700 uppercase">
                      Câu ví dụ
                    </p>
                    <p className="font-hanzi text-base font-semibold text-slate-900">
                      {currentQuestion.vocab.meta.example}
                    </p>
                    <p className="text-xs font-medium text-sky-700">
                      {currentQuestion.vocab.meta.examplePinyin ||
                        autoGeneratePinyin(currentQuestion.vocab.meta.example)}
                    </p>
                    {currentQuestion.vocab.meta.exampleMeaning && (
                      <p className="text-xs text-slate-600">
                        {currentQuestion.vocab.meta.exampleMeaning}
                      </p>
                    )}
                  </div>
                  <SpeakButton text={currentQuestion.vocab.meta.example} className="shrink-0" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ==================== PHASE 3: TỔNG KẾT KẾT QUẢ ====================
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
            Hoàn thành bài trắc nghiệm!
          </h1>
          <p className="mt-1 text-sm text-slate-500">Thời gian làm bài: {minutesStr}</p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-emerald-50 p-3.5">
              <p className="text-2xl font-extrabold text-emerald-700">{sessionResult.correct}</p>
              <p className="text-xs font-medium text-emerald-700/80">Câu đúng</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3.5">
              <p className="text-2xl font-extrabold text-rose-700">{sessionResult.wrong}</p>
              <p className="text-xs font-medium text-rose-700/80">Câu sai</p>
            </div>
            <div className="rounded-2xl bg-sky-50 p-3.5">
              <p className="text-2xl font-extrabold text-sky-700">{sessionResult.accuracy}%</p>
              <p className="text-xs font-medium text-sky-700/80">Chính xác</p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {sessionResult.wrongVocabs.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(sessionResult.wrongVocabs)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700"
              >
                <RotateCcw className="h-4 w-4" />
                Ôn lại {sessionResult.wrongVocabs.length} từ vừa sai
              </button>
            )}
            <button
              type="button"
              onClick={() => startQuiz()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-900"
            >
              <Shuffle className="h-4 w-4" />
              Làm lại (Đảo thứ tự mới)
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

        {sessionResult.wrongVocabs.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Danh sách từ cần ôn lại ({sessionResult.wrongVocabs.length} từ)
            </h2>
            <div className="divide-y divide-slate-100">
              {sessionResult.wrongVocabs.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-hanzi text-xl font-bold text-slate-900">{v.hanzi}</span>
                      <span className="text-sm font-semibold text-sky-700">{v.pinyin}</span>
                    </div>
                    <p className="text-sm text-slate-600">{v.meaning}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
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
