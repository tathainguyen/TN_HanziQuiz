import {
  ArrowRight,
  Check,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  PenTool,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  SquareStack,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBackHandler } from '../../core/navigation/backNavigation';
import { normalizeSearchText } from '../../core/utils/chinese';
import { fisherYatesShuffle } from '../../core/utils/shuffle';
import {
  CORE_RADICALS_HSK13,
  RADICAL_GROUPS,
  type CoreRadical,
  type RadicalGroupId,
} from '../../services/hanzi/radicalsData';
import {
  recordRadicalReview,
  toggleRadicalMastered,
  useRadicalProgress,
} from '../../services/storage/charStudyStore';

interface RadicalsStudyViewProps {
  onInspectChar: (word: { hanzi: string; pinyin?: string; meaning?: string }) => void;
}

type RadicalSubMode = 'browse' | 'flashcard' | 'quiz';
type RadicalDirection = 'mixed' | 'symbol_to_meaning' | 'meaning_to_symbol';
type ScopeFilter = 'all' | 'unmastered' | RadicalGroupId;

interface RadicalFlashcard {
  id: string;
  radical: CoreRadical;
  frontIsSymbol: boolean;
}

interface RadicalQuizQuestion {
  id: string;
  radical: CoreRadical;
  askSymbol: boolean;
  options: Array<{ id: string; radical: CoreRadical; isCorrect: boolean }>;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;

export function RadicalsStudyView({ onInspectChar }: RadicalsStudyViewProps) {
  const progressMap = useRadicalProgress();

  const [subMode, setSubMode] = useState<RadicalSubMode>('browse');
  const [browseFilter, setBrowseFilter] = useState<'all' | 'unmastered' | 'mastered' | RadicalGroupId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Cấu hình chung cho Lật thẻ & Trắc nghiệm bộ thủ
  const [studyScope, setStudyScope] = useState<ScopeFilter>('all');
  const [studyDirection, setStudyDirection] = useState<RadicalDirection>('mixed');

  // Trạng thái Lật thẻ bộ thủ
  const [fcPhase, setFcPhase] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [fcCards, setFcCards] = useState<RadicalFlashcard[]>([]);
  const [fcIndex, setFcIndex] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcKnown, setFcKnown] = useState(0);
  const [fcForgotten, setFcForgotten] = useState<CoreRadical[]>([]);

  // Trạng thái Trắc nghiệm bộ thủ
  const [qzPhase, setQzPhase] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [qzQuestions, setQzQuestions] = useState<RadicalQuizQuestion[]>([]);
  const [qzIndex, setQzIndex] = useState(0);
  const [qzSelectedId, setQzSelectedId] = useState<string | null>(null);
  const [qzCorrect, setQzCorrect] = useState(0);
  const [qzWrongList, setQzWrongList] = useState<CoreRadical[]>([]);

  // Nút Back Android: ưu tiên quay về màn cấu hình / danh sách bộ thủ
  useBackHandler(
    subMode !== 'browse',
    () => {
      if (subMode === 'flashcard' && fcPhase !== 'setup') {
        setFcPhase('setup');
        return;
      }
      if (subMode === 'quiz' && qzPhase !== 'setup') {
        setQzPhase('setup');
        return;
      }
      setSubMode('browse');
    },
    55,
  );

  const masteredCount = useMemo(
    () => CORE_RADICALS_HSK13.filter((r) => progressMap[r.id]?.mastered).length,
    [progressMap],
  );

  const filteredBrowseRadicals = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return CORE_RADICALS_HSK13.filter((r) => {
      const isMastered = Boolean(progressMap[r.id]?.mastered);
      if (browseFilter === 'mastered' && !isMastered) return false;
      if (browseFilter === 'unmastered' && isMastered) return false;
      if (
        browseFilter !== 'all' &&
        browseFilter !== 'mastered' &&
        browseFilter !== 'unmastered' &&
        r.group !== browseFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeSearchText(
        `${r.display} ${r.name} ${r.meaning} ${r.mnemonic} ${r.examples.map((e) => `${e.hanzi} ${e.pinyin} ${e.meaning}`).join(' ')}`,
      );
      return haystack.includes(q) || r.display.includes(searchQuery.trim());
    });
  }, [browseFilter, progressMap, searchQuery]);

  const studyPool = useMemo(() => {
    if (studyScope === 'all') return CORE_RADICALS_HSK13;
    if (studyScope === 'unmastered') {
      return CORE_RADICALS_HSK13.filter((r) => !progressMap[r.id]?.mastered);
    }
    return CORE_RADICALS_HSK13.filter((r) => r.group === studyScope);
  }, [studyScope, progressMap]);

  // ==================== BẮT ĐẦU LẬT THẺ BỘ THỦ ====================
  const startRadicalFlashcards = useCallback(
    (overrideList?: CoreRadical[]) => {
      const source = overrideList ?? studyPool;
      if (source.length === 0) return;
      const shuffled = fisherYatesShuffle(source);
      const cards: RadicalFlashcard[] = shuffled.map((radical, idx) => ({
        id: `${radical.id}-${Date.now()}-${idx}`,
        radical,
        frontIsSymbol:
          studyDirection === 'symbol_to_meaning'
            ? true
            : studyDirection === 'meaning_to_symbol'
              ? false
              : Math.random() < 0.5,
      }));
      setFcCards(cards);
      setFcIndex(0);
      setFcFlipped(false);
      setFcKnown(0);
      setFcForgotten([]);
      setFcPhase('playing');
    },
    [studyPool, studyDirection],
  );

  const handleRateRadicalCard = useCallback(
    (known: boolean) => {
      const card = fcCards[fcIndex];
      if (!card) return;
      recordRadicalReview(card.radical.id, known);

      const nextKnown = fcKnown + (known ? 1 : 0);
      const nextForgotten = known
        ? fcForgotten
        : fcForgotten.some((r) => r.id === card.radical.id)
          ? fcForgotten
          : [...fcForgotten, card.radical];

      setFcKnown(nextKnown);
      setFcForgotten(nextForgotten);

      if (fcIndex + 1 < fcCards.length) {
        setFcIndex((i) => i + 1);
        setFcFlipped(false);
      } else {
        setFcPhase('summary');
      }
    },
    [fcCards, fcIndex, fcKnown, fcForgotten],
  );

  // Phím tắt PC cho Lật thẻ bộ thủ
  useEffect(() => {
    if (subMode !== 'flashcard' || fcPhase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFcFlipped((v) => !v);
      } else if (fcFlipped && (e.key === '1' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        handleRateRadicalCard(false);
      } else if (fcFlipped && (e.key === '2' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleRateRadicalCard(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subMode, fcPhase, fcFlipped, handleRateRadicalCard]);

  // ==================== BẮT ĐẦU TRẮC NGHIỆM BỘ THỦ ====================
  const startRadicalQuiz = useCallback(
    (overrideList?: CoreRadical[]) => {
      const source = overrideList ?? studyPool;
      if (source.length === 0) return;
      const shuffled = fisherYatesShuffle(source);
      const questions: RadicalQuizQuestion[] = shuffled.map((radical, idx) => {
        const askSymbol =
          studyDirection === 'symbol_to_meaning'
            ? true
            : studyDirection === 'meaning_to_symbol'
              ? false
              : Math.random() < 0.5;
        const distractors = fisherYatesShuffle(
          CORE_RADICALS_HSK13.filter((r) => r.id !== radical.id),
        ).slice(0, 3);
        const options = fisherYatesShuffle([
          { id: `${radical.id}-ok`, radical, isCorrect: true },
          ...distractors.map((d, dIdx) => ({
            id: `${d.id}-d-${dIdx}`,
            radical: d,
            isCorrect: false,
          })),
        ]);
        return {
          id: `${radical.id}-q-${Date.now()}-${idx}`,
          radical,
          askSymbol,
          options,
        };
      });
      setQzQuestions(questions);
      setQzIndex(0);
      setQzSelectedId(null);
      setQzCorrect(0);
      setQzWrongList([]);
      setQzPhase('playing');
    },
    [studyPool, studyDirection],
  );

  const currentQz = qzQuestions[qzIndex] ?? null;

  const handleAnswerRadicalQuiz = useCallback(
    (option: { id: string; radical: CoreRadical; isCorrect: boolean }) => {
      if (!currentQz || qzSelectedId !== null) return;
      setQzSelectedId(option.id);
      recordRadicalReview(currentQz.radical.id, option.isCorrect);
      if (option.isCorrect) {
        setQzCorrect((c) => c + 1);
      } else {
        setQzWrongList((prev) =>
          prev.some((r) => r.id === currentQz.radical.id) ? prev : [...prev, currentQz.radical],
        );
      }
    },
    [currentQz, qzSelectedId],
  );

  const handleNextRadicalQuiz = useCallback(() => {
    if (qzIndex + 1 < qzQuestions.length) {
      setQzIndex((i) => i + 1);
      setQzSelectedId(null);
    } else {
      setQzPhase('summary');
    }
  }, [qzIndex, qzQuestions.length]);

  // Phím tắt PC cho Trắc nghiệm bộ thủ
  useEffect(() => {
    if (subMode !== 'quiz' || qzPhase !== 'playing' || !currentQz) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (qzSelectedId === null) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && currentQz.options[idx]) {
          e.preventDefault();
          handleAnswerRadicalQuiz(currentQz.options[idx]);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextRadicalQuiz();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subMode, qzPhase, currentQz, qzSelectedId, handleAnswerRadicalQuiz, handleNextRadicalQuiz]);

  // ==================== CHỌN PHẠM VI & CHIỀU CHUNG CHO FLASHCARD / QUIZ BỘ THỦ ====================
  const renderStudySetup = (kind: 'flashcard' | 'quiz') => {
    const isFc = kind === 'flashcard';
    const unmasteredCount = CORE_RADICALS_HSK13.filter((r) => !progressMap[r.id]?.mastered).length;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {isFc ? 'Lật thẻ 60 Bộ thủ cốt lõi HSK 1–3' : 'Trắc nghiệm 60 Bộ thủ cốt lõi HSK 1–3'}
            </h2>
            <p className="text-xs text-slate-500">
              Thuộc nhanh bộ thủ theo từng nhóm 10 bộ để nhìn chữ Hán là nhận ra ngay ý nghĩa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSubMode('browse')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            ← Về bảng 60 bộ thủ
          </button>
        </div>

        {/* Chọn nhóm bộ thủ */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-slate-900">1. Chọn nhóm bộ thủ</p>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
              {studyPool.length} bộ
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStudyScope('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                studyScope === 'all'
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-200'
              }`}
            >
              Tất cả 60 bộ
            </button>
            <button
              type="button"
              onClick={() => setStudyScope('unmastered')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                studyScope === 'unmastered'
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-200'
              }`}
            >
              Chỉ bộ chưa thuộc ({unmasteredCount})
            </button>
            {RADICAL_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setStudyScope(g.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  studyScope === g.id
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-200'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chọn chiều hỏi */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
          <p className="text-sm font-bold text-slate-900">2. Chọn chiều luyện tập</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              {
                id: 'mixed' as const,
                title: 'Hỗn hợp ngẫu nhiên',
                desc: 'Xen kẽ Bộ thủ → Nghĩa và Nghĩa → Bộ thủ',
              },
              {
                id: 'symbol_to_meaning' as const,
                title: 'Bộ thủ → Tên & Nghĩa',
                desc: 'Nhìn 氵 / 忄 đoán tên bộ và ý nghĩa cốt lõi',
              },
              {
                id: 'meaning_to_symbol' as const,
                title: 'Nghĩa → Bộ thủ',
                desc: 'Nhìn nghĩa (nước, lời nói...) nhớ mặt bộ thủ',
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStudyDirection(opt.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  studyDirection === opt.id
                    ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-bold text-slate-900">{opt.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row">
          <p className="text-sm font-bold text-slate-900">
            {studyPool.length > 0
              ? `Sẵn sàng ${isFc ? 'lật' : 'làm trắc nghiệm'} ${studyPool.length} bộ thủ!`
              : 'Bạn đã thuộc hết tất cả bộ thủ! Chọn "Tất cả 60 bộ" để ôn lại.'}
          </p>
          <button
            type="button"
            disabled={studyPool.length === 0}
            onClick={() => (isFc ? startRadicalFlashcards() : startRadicalQuiz())}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-40 sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current" />
            {isFc ? 'Bắt đầu lật thẻ bộ thủ' : 'Bắt đầu trắc nghiệm bộ thủ'}
          </button>
        </div>
      </div>
    );
  };

  // ==================== VIEW 2: LẬT THẺ BỘ THỦ ====================
  if (subMode === 'flashcard') {
    if (fcPhase === 'setup') return renderStudySetup('flashcard');

    if (fcPhase === 'playing') {
      const card = fcCards[fcIndex];
      if (!card) return null;
      const pct = Math.round(((fcIndex + (fcFlipped ? 0.5 : 0)) / fcCards.length) * 100);

      return (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setFcPhase('setup')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Thoát
            </button>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="text-slate-600">
                Bộ {fcIndex + 1} / {fcCards.length}
              </span>
              <span className="text-emerald-600">✓ {fcKnown}</span>
              <span className="text-rose-600">↻ {fcForgotten.length}</span>
            </div>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>

          <div key={card.id} className="flashcard-perspective">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFcFlipped((v) => !v)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFcFlipped((v) => !v);
                }
              }}
              className={`flashcard-inner cursor-pointer select-none ${fcFlipped ? 'is-flipped' : ''}`}
            >
              {/* Mặt trước */}
              <div
                className={`flashcard-face flex min-h-[260px] flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8 ${
                  fcFlipped ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                    {card.frontIsSymbol ? 'Bộ thủ → Nghĩa' : 'Nghĩa → Bộ thủ'}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                    Mặt trước
                  </span>
                </div>

                <div className="my-6 flex flex-col items-center justify-center gap-2">
                  {card.frontIsSymbol ? (
                    <p className="font-hanzi text-5xl font-bold text-sky-700 sm:text-6xl">
                      {card.radical.display}
                    </p>
                  ) : (
                    <>
                      <p className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                        {card.radical.meaning}
                      </p>
                      <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-500">
                        {card.radical.name}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                  <RotateCw className="h-3.5 w-3.5" />
                  Chạm hoặc nhấn Space để lật xem đáp án
                </div>
              </div>

              {/* Mặt sau */}
              <div
                className={`flashcard-face flashcard-face-back flex min-h-[260px] flex-col justify-between rounded-3xl border-2 border-sky-200 bg-white p-6 text-center shadow-sm sm:p-8 ${
                  fcFlipped ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                    {card.radical.name}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    Đáp án
                  </span>
                </div>

                <div className="my-4 space-y-3">
                  <p className="font-hanzi text-4xl font-bold text-sky-700 sm:text-5xl">
                    {card.radical.display}
                  </p>
                  <p className="text-lg font-extrabold text-slate-900">{card.radical.meaning}</p>
                  <p className="mx-auto max-w-md rounded-xl bg-sky-50/70 px-3.5 py-2 text-xs leading-relaxed text-slate-600">
                    <Lightbulb className="mr-1 inline h-3.5 w-3.5 text-sky-600" />
                    {card.radical.mnemonic}
                  </p>

                  <div
                    className="flex flex-wrap items-center justify-center gap-1.5 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {card.radical.examples.map((ex) => (
                      <button
                        key={ex.hanzi}
                        type="button"
                        onClick={() => onInspectChar(ex)}
                        className="inline-flex items-baseline gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs transition hover:border-sky-300 hover:bg-sky-50"
                      >
                        <span className="font-hanzi text-base font-bold text-slate-900">
                          {ex.hanzi}
                        </span>
                        <span className="font-semibold text-sky-700">{ex.pinyin}</span>
                        <span className="text-slate-500">{ex.meaning}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-400">Bấm chữ ví dụ để mở xem nét &amp; chiết tự</p>
              </div>
            </div>
          </div>

          {!fcFlipped ? (
            <button
              type="button"
              onClick={() => setFcFlipped(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
            >
              <RotateCw className="h-4 w-4" />
              Lật xem đáp án (Space)
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleRateRadicalCard(false)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-bold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-5 w-5" />
                Chưa thuộc
              </button>
              <button
                type="button"
                onClick={() => handleRateRadicalCard(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-5 w-5" />
                Đã thuộc
              </button>
            </div>
          )}
        </div>
      );
    }

    // Summary Lật thẻ bộ thủ
    const total = fcCards.length;
    const pct = total > 0 ? Math.round((fcKnown / total) * 100) : 0;
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
          <Trophy className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Hoàn thành lật thẻ bộ thủ!</h2>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <p className="text-2xl font-extrabold text-emerald-700">{fcKnown}</p>
            <p className="text-xs text-emerald-700/80">Đã thuộc</p>
          </div>
          <div className="rounded-2xl bg-rose-50 p-3">
            <p className="text-2xl font-extrabold text-rose-700">{fcForgotten.length}</p>
            <p className="text-xs text-rose-700/80">Chưa thuộc</p>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3">
            <p className="text-2xl font-extrabold text-sky-700">{pct}%</p>
            <p className="text-xs text-sky-700/80">Tỷ lệ</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {fcForgotten.length > 0 && (
            <button
              type="button"
              onClick={() => startRadicalFlashcards(fcForgotten)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
            >
              <RotateCcw className="h-4 w-4" />
              Lật lại {fcForgotten.length} bộ chưa thuộc
            </button>
          )}
          <button
            type="button"
            onClick={() => startRadicalFlashcards()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-900"
          >
            <Shuffle className="h-4 w-4" />
            Lật lại (Đảo mới)
          </button>
          <button
            type="button"
            onClick={() => setSubMode('browse')}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Về bảng bộ thủ
          </button>
        </div>
      </div>
    );
  }

  // ==================== VIEW 3: TRẮC NGHIỆM BỘ THỦ ====================
  if (subMode === 'quiz') {
    if (qzPhase === 'setup') return renderStudySetup('quiz');

    if (qzPhase === 'playing' && currentQz) {
      const answered = qzSelectedId !== null;
      const pct = Math.round(((qzIndex + (answered ? 1 : 0)) / qzQuestions.length) * 100);

      return (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setQzPhase('setup')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Thoát
            </button>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="text-slate-600">
                Câu {qzIndex + 1} / {qzQuestions.length}
              </span>
              <span className="text-emerald-600">✓ {qzCorrect}</span>
              <span className="text-rose-600">✗ {qzWrongList.length}</span>
            </div>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              {currentQz.askSymbol ? 'Bộ thủ → Chọn nghĩa đúng' : 'Nghĩa → Chọn bộ thủ đúng'}
            </span>
            <div className="mt-5 mb-2 flex min-h-[76px] flex-col items-center justify-center">
              {currentQz.askSymbol ? (
                <p className="font-hanzi text-5xl font-bold text-sky-700 sm:text-6xl">
                  {currentQz.radical.display}
                </p>
              ) : (
                <>
                  <p className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {currentQz.radical.meaning}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-400">
                    ({currentQz.radical.name})
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentQz.options.map((opt, idx) => {
              const isSelected = qzSelectedId === opt.id;
              let cls =
                'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40 active:scale-[0.99]';
              if (answered) {
                if (opt.isCorrect) cls = 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-500';
                else if (isSelected) cls = 'border-rose-400 bg-rose-50/80 ring-1 ring-rose-400';
                else cls = 'border-slate-200 bg-slate-50/70 opacity-60';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswerRadicalQuiz(opt)}
                  className={`flex min-h-[72px] items-center gap-3 rounded-2xl border p-4 text-left transition ${cls}`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      answered && opt.isCorrect
                        ? 'bg-emerald-600 text-white'
                        : answered && isSelected && !opt.isCorrect
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {OPTION_KEYS[idx]}
                  </span>
                  <div className="min-w-0 flex-1">
                    {currentQz.askSymbol ? (
                      <div>
                        <p className="text-sm font-bold text-slate-900">{opt.radical.meaning}</p>
                        <p className="text-xs font-medium text-sky-700">{opt.radical.name}</p>
                      </div>
                    ) : (
                      <span className="font-hanzi text-2xl font-bold text-slate-900">
                        {opt.radical.display}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-hanzi text-2xl font-bold text-sky-700">
                      {currentQz.radical.display}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {currentQz.radical.name}
                    </span>
                    <span className="text-sm text-slate-600">— {currentQz.radical.meaning}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500">
                    <Lightbulb className="mr-1 inline h-3.5 w-3.5 text-sky-600" />
                    {currentQz.radical.mnemonic}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNextRadicalQuiz}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
                >
                  {qzIndex + 1 < qzQuestions.length ? 'Câu tiếp theo' : 'Xem kết quả'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                <span className="text-[11px] font-bold text-slate-400">Chữ ví dụ:</span>
                {currentQz.radical.examples.map((ex) => (
                  <button
                    key={ex.hanzi}
                    type="button"
                    onClick={() => onInspectChar(ex)}
                    className="inline-flex items-baseline gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs hover:border-sky-300 hover:bg-sky-50"
                  >
                    <span className="font-hanzi font-bold text-slate-900">{ex.hanzi}</span>
                    <span className="text-sky-700">{ex.pinyin}</span>
                    <span className="text-slate-500">{ex.meaning}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Summary Trắc nghiệm bộ thủ
    const total = qzQuestions.length;
    const pct = total > 0 ? Math.round((qzCorrect / total) * 100) : 0;
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
          <Trophy className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Hoàn thành trắc nghiệm bộ thủ!</h2>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <p className="text-2xl font-extrabold text-emerald-700">{qzCorrect}</p>
            <p className="text-xs text-emerald-700/80">Đúng</p>
          </div>
          <div className="rounded-2xl bg-rose-50 p-3">
            <p className="text-2xl font-extrabold text-rose-700">{qzWrongList.length}</p>
            <p className="text-xs text-rose-700/80">Sai</p>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3">
            <p className="text-2xl font-extrabold text-sky-700">{pct}%</p>
            <p className="text-xs text-sky-700/80">Chính xác</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {qzWrongList.length > 0 && (
            <button
              type="button"
              onClick={() => startRadicalQuiz(qzWrongList)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
            >
              <RotateCcw className="h-4 w-4" />
              Ôn lại {qzWrongList.length} bộ vừa sai
            </button>
          )}
          <button
            type="button"
            onClick={() => startRadicalQuiz()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-900"
          >
            <Shuffle className="h-4 w-4" />
            Làm lại (Đảo mới)
          </button>
          <button
            type="button"
            onClick={() => setSubMode('browse')}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Về bảng bộ thủ
          </button>
        </div>
      </div>
    );
  }

  // ==================== VIEW 1: KHÁM PHÁ & THUỘC 60 BỘ THỦ CỐT LÕI ====================
  const masteryPct = Math.round((masteredCount / CORE_RADICALS_HSK13.length) * 100);

  return (
    <div className="space-y-5">
      {/* Thanh tiến độ + Nút mở Lật thẻ & Trắc nghiệm bộ thủ */}
      <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              60 Bộ thủ cốt lõi HSK 1–3 ({masteredCount}/{CORE_RADICALS_HSK13.length} đã thuộc)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Phủ hơn 85% từ vựng HSK 1–3. Thuộc bộ thủ xong, bạn nhìn chữ Hán sẽ tự ghép ra nghĩa cực nhanh!
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFcPhase('setup');
                setSubMode('flashcard');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-100"
            >
              <SquareStack className="h-4 w-4" />
              Lật thẻ bộ thủ
            </button>
            <button
              type="button"
              onClick={() => {
                setQzPhase('setup');
                setSubMode('quiz');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
            >
              <GraduationCap className="h-4 w-4" />
              Trắc nghiệm bộ thủ
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${masteryPct}%` }}
            />
          </div>
          <span className="text-xs font-bold text-sky-700">{masteryPct}%</span>
        </div>
      </div>

      {/* Tìm kiếm & Lọc theo 6 nhóm chủ đề */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bộ thủ theo ký tự (氵, 忄), tên bộ (thuy, ngon) hoặc nghĩa (nuoc, nguoi)..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: `Tất cả (${CORE_RADICALS_HSK13.length})` },
            { id: 'unmastered' as const, label: `Chưa thuộc (${CORE_RADICALS_HSK13.length - masteredCount})` },
            { id: 'mastered' as const, label: `Đã thuộc (${masteredCount})` },
            ...RADICAL_GROUPS.map((g) => ({ id: g.id, label: g.label })),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBrowseFilter(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                browseFilter === tab.id
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-sky-200 hover:text-sky-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lưới thẻ 60 bộ thủ */}
      {filteredBrowseRadicals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-10 text-center text-sm text-slate-500">
          Không tìm thấy bộ thủ phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredBrowseRadicals.map((rad) => {
            const mastered = Boolean(progressMap[rad.id]?.mastered);
            return (
              <div
                key={rad.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 shadow-xs transition ${
                  mastered
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : 'border-slate-200/80 bg-white hover:border-sky-200'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 min-w-[56px] items-center justify-center rounded-xl bg-sky-50 px-2 font-hanzi text-2xl font-bold text-sky-700">
                        {rad.display}
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{rad.name}</p>
                        <p className="text-xs font-semibold text-sky-800">{rad.meaning}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleRadicalMastered(rad.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                        mastered
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'border border-slate-200 bg-slate-50 text-slate-500 hover:border-emerald-300 hover:text-emerald-700'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {mastered ? 'Đã thuộc' : 'Chưa thuộc'}
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">{rad.mnemonic}</p>
                </div>

                {/* Chữ HSK 1–3 minh họa — bấm vào mở ngay Xem cách viết & Chiết tự */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
                    <PenTool className="h-3 w-3" />
                    Ví dụ:
                  </span>
                  {rad.examples.map((ex) => (
                    <button
                      key={ex.hanzi}
                      type="button"
                      onClick={() => onInspectChar(ex)}
                      title={`Bấm để xem cách viết & chiết tự chữ "${ex.hanzi}"`}
                      className="inline-flex items-baseline gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs transition hover:border-sky-300 hover:bg-sky-50"
                    >
                      <span className="font-hanzi text-sm font-bold text-slate-900">
                        {ex.hanzi}
                      </span>
                      <span className="font-medium text-sky-700">{ex.pinyin}</span>
                      <span className="text-[11px] text-slate-500">{ex.meaning}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
