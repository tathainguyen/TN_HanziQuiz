import HanziWriter, { type CharacterJson } from 'hanzi-writer';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { extractHanziChars } from '../../core/utils/chinese';
import { SpeakButton } from '../../shared/components/SpeakButton';

interface HanziWriterPanelProps {
  text: string;
  pinyin?: string;
  meaning?: string;
  compact?: boolean;
}

type WriterMode = 'watch' | 'practice';

export function HanziWriterPanel({
  text,
  pinyin,
  meaning,
  compact = false,
}: HanziWriterPanelProps) {
  const chars = useMemo(() => extractHanziChars(text), [text]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mode, setMode] = useState<WriterMode>('watch');
  const [speed, setSpeed] = useState<number>(1);
  const [showOutline, setShowOutline] = useState<boolean>(true);
  const [highlightRadical, setHighlightRadical] = useState<boolean>(true);

  const [charData, setCharData] = useState<CharacterJson | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [stepIndex, setStepIndex] = useState<number>(0);

  const [practiceCompleted, setPracticeCompleted] = useState<boolean>(false);
  const [practiceMistakes, setPracticeMistakes] = useState<number>(0);
  const [practiceStrokeNum, setPracticeStrokeNum] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [text]);

  const activeChar = chars[activeIndex] ?? '';
  const canvasSize = compact ? 220 : 260;

  useEffect(() => {
    if (!activeChar) {
      setCharData(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setStepIndex(0);
    setPracticeCompleted(false);
    setPracticeMistakes(0);
    setPracticeStrokeNum(0);

    HanziWriter.loadCharacterData(activeChar)
      .then((data) => {
        if (cancelled) return;
        setCharData((data as CharacterJson) ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setCharData(null);
        setLoadError(
          `Không tải được dữ liệu nét viết cho chữ "${activeChar}". Kiểm tra kết nối mạng (sau khi tải 1 lần sẽ được lưu cache offline).`,
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChar]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !activeChar || !charData) return;

    el.innerHTML = '';
    setIsPlaying(false);
    setPracticeCompleted(false);
    setPracticeMistakes(0);
    setPracticeStrokeNum(0);

    const writer = HanziWriter.create(el, activeChar, {
      width: canvasSize,
      height: canvasSize,
      padding: 16,
      strokeAnimationSpeed: speed,
      delayBetweenStrokes: Math.max(160, Math.round(350 / speed)),
      showOutline,
      showCharacter: mode === 'watch',
      strokeColor: '#0f172a',
      radicalColor: highlightRadical ? '#0284c7' : '#0f172a',
      outlineColor: '#cbd5e1',
      drawingColor: '#0284c7',
      drawingWidth: 18,
      highlightColor: '#0ea5e9',
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      charDataLoader: () => Promise.resolve(charData),
    });

    writerRef.current = writer;

    if (mode === 'watch') {
      setIsPlaying(true);
      writer.animateCharacter({
        onComplete: () => {
          setIsPlaying(false);
          setStepIndex(charData.strokes.length);
        },
      });
    } else {
      writer.quiz({
        onMistake: () => {
          setPracticeMistakes((m) => m + 1);
        },
        onCorrectStroke: (strokeData) => {
          setPracticeStrokeNum(strokeData.strokeNum + 1);
        },
        onComplete: (summaryData) => {
          setPracticeCompleted(true);
          setPracticeMistakes(summaryData.totalMistakes);
          setPracticeStrokeNum(charData.strokes.length);
        },
      });
    }

    return () => {
      try {
        writer.cancelQuiz();
      } catch {
        // ignore
      }
      el.innerHTML = '';
      writerRef.current = null;
    };
  }, [activeChar, charData, mode, speed, showOutline, highlightRadical, canvasSize]);

  const totalStrokes = charData?.strokes.length ?? 0;

  const handleAnimateAll = () => {
    const writer = writerRef.current;
    if (!writer || !charData) return;
    setMode('watch');
    setIsPlaying(true);
    setStepIndex(0);
    writer.animateCharacter({
      onComplete: () => {
        setIsPlaying(false);
        setStepIndex(charData.strokes.length);
      },
    });
  };

  const handleTogglePause = () => {
    const writer = writerRef.current;
    if (!writer) return;
    if (isPlaying) {
      writer.pauseAnimation();
      setIsPlaying(false);
    } else {
      writer.resumeAnimation();
      setIsPlaying(true);
    }
  };

  const handleStepNext = () => {
    const writer = writerRef.current;
    if (!writer || !charData) return;
    if (stepIndex >= totalStrokes) {
      writer.hideCharacter();
      setStepIndex(1);
      writer.animateStroke(0);
      return;
    }
    const nextStroke = stepIndex;
    if (nextStroke === 0) {
      writer.hideCharacter();
    }
    setIsPlaying(false);
    writer.animateStroke(nextStroke);
    setStepIndex(nextStroke + 1);
  };

  const handleStepReset = () => {
    const writer = writerRef.current;
    if (!writer) return;
    setIsPlaying(false);
    setStepIndex(0);
    if (mode === 'watch') {
      writer.hideCharacter();
    } else {
      setPracticeCompleted(false);
      setPracticeMistakes(0);
      setPracticeStrokeNum(0);
      writer.quiz({
        onMistake: () => setPracticeMistakes((m) => m + 1),
        onCorrectStroke: (s) => setPracticeStrokeNum(s.strokeNum + 1),
        onComplete: (summary) => {
          setPracticeCompleted(true);
          setPracticeMistakes(summary.totalMistakes);
          setPracticeStrokeNum(totalStrokes);
        },
      });
    }
  };

  if (chars.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
        Không có ký tự chữ Hán nào để hiển thị nét viết. Hãy nhập chữ Hán (ví dụ: 你好, 学习).
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header từ vựng + Chọn từng chữ đơn trong từ ghép (giống Hanzii) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-hanzi text-2xl font-bold text-slate-900">{text}</span>
            {pinyin && <span className="text-sm font-semibold text-sky-700">{pinyin}</span>}
            <SpeakButton text={text} />
          </div>
          {meaning && <p className="mt-0.5 text-sm text-slate-600">{meaning}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chars.map((ch, idx) => (
            <button
              key={`${ch}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`font-hanzi flex h-11 w-11 items-center justify-center rounded-xl border text-xl font-bold transition ${
                idx === activeIndex
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-sky-300 hover:bg-sky-50'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>

      {/* Chuyển chế độ Xem nét / Tập viết */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setMode('watch')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
            mode === 'watch'
              ? 'bg-white text-sky-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Play className="h-4 w-4" />
          Xem cách viết
        </button>
        <button
          type="button"
          onClick={() => setMode('practice')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
            mode === 'practice'
              ? 'bg-white text-sky-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PenTool className="h-4 w-4" />
          Tập viết theo nét
        </button>
      </div>

      {/* Khu vực khung chữ Mễ + Bộ điều khiển */}
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-center">
        <div className="flex flex-col items-center">
          <div
            className="hanzi-grid-bg relative flex items-center justify-center overflow-hidden rounded-2xl border-2 border-sky-200 shadow-inner touch-none select-none"
            style={{ width: canvasSize, height: canvasSize }}
          >
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 text-xs font-medium text-slate-500">
                Đang tải nét chữ...
              </div>
            )}
            {loadError && (
              <div className="p-4 text-center text-xs leading-relaxed text-rose-600">
                {loadError}
              </div>
            )}
            <div ref={containerRef} className="cursor-crosshair" />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
              Tổng: {totalStrokes} nét
            </span>
            {charData?.radStrokes && charData.radStrokes.length > 0 && highlightRadical && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-700">
                <span className="h-2 w-2 rounded-full bg-sky-600" />
                Bộ thủ ({charData.radStrokes.length} nét)
              </span>
            )}
            {mode === 'practice' && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                Đã viết: {practiceStrokeNum}/{totalStrokes} • Sai: {practiceMistakes}
              </span>
            )}
          </div>
        </div>

        {/* Cột nút điều khiển */}
        <div className="flex w-full max-w-xs flex-col gap-3">
          {mode === 'watch' ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleAnimateAll}
                  disabled={!charData}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-40"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Viết lại
                </button>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  disabled={!charData}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? 'Tạm dừng' : 'Tiếp tục'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleStepReset}
                  disabled={!charData}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  Xóa khung
                </button>
                <button
                  type="button"
                  onClick={handleStepNext}
                  disabled={!charData}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Từng nét ({Math.min(stepIndex, totalStrokes)}/{totalStrokes})
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="mb-2 text-xs font-semibold text-slate-500">Tốc độ viết</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { value: 0.5, label: '0.5x Chậm' },
                    { value: 1, label: '1x Vừa' },
                    { value: 1.8, label: '1.8x Nhanh' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSpeed(opt.value)}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        speed === opt.value
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600">
                <p className="font-semibold text-slate-900">Hướng dẫn tập viết:</p>
                <p className="mt-1">
                  Dùng chuột hoặc ngón tay vẽ từng nét theo đúng thứ tự. Nếu vẽ sai 2 lần, khung sẽ tự động nháy nét gợi ý.
                </p>
              </div>

              {practiceCompleted && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    Hoàn thành chữ "{activeChar}"!
                  </div>
                  <p className="mt-1 text-xs text-emerald-700">
                    Số lần vẽ sai nét: {practiceMistakes}.
                  </p>
                  {activeIndex < chars.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setActiveIndex(activeIndex + 1)}
                      className="mt-2.5 w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Tập viết chữ tiếp theo: {chars[activeIndex + 1]} →
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleStepReset}
                disabled={!charData}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                Viết lại chữ này
              </button>
            </div>
          )}

          {/* Tùy chọn hiển thị nét mờ & tô màu bộ thủ */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowOutline((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showOutline
                  ? 'border-slate-300 bg-white text-slate-800'
                  : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
            >
              {showOutline ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Nét mờ
            </button>
            <button
              type="button"
              onClick={() => setHighlightRadical((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                highlightRadical
                  ? 'border-sky-200 bg-sky-50 text-sky-700'
                  : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Màu bộ thủ
            </button>
          </div>
        </div>
      </div>

      {/* Dải minh họa thứ tự từng nét (giống Hanzii) */}
      {charData && charData.strokes.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Layers className="h-4 w-4 text-sky-600" />
            Thứ tự từng nét chữ "{activeChar}" (1 → {charData.strokes.length})
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {charData.strokes.map((_stroke, idx) => (
              <div key={idx} className="flex shrink-0 flex-col items-center gap-1">
                <div className="hanzi-grid-bg h-14 w-14 rounded-lg border border-slate-200 p-1">
                  <svg viewBox="0 0 1024 1024" className="h-full w-full">
                    <g transform="scale(1, -1) translate(0, -900)">
                      {charData.strokes.map((path, pIdx) => (
                        <path key={`bg-${pIdx}`} d={path} fill="#e2e8f0" />
                      ))}
                      {charData.strokes.slice(0, idx + 1).map((path, pIdx) => (
                        <path
                          key={`fg-${pIdx}`}
                          d={path}
                          fill={pIdx === idx ? '#0284c7' : '#334155'}
                        />
                      ))}
                    </g>
                  </svg>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Nét {idx + 1}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
