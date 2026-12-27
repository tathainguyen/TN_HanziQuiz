import { BookMarked, Loader2, PenTool, Puzzle, Search, Sparkles, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { autoGeneratePinyin, extractHanziChars } from '../../core/utils/chinese';
import {
  fetchOnlineExampleSentence,
  lookupExactOffline,
  searchDictionarySuggestions,
  type DictionaryMatch,
} from '../../services/dictionary/autoFillService';
import { getLoadedHsk3Entries } from '../../services/dictionary/hsk3Loader';
import { db } from '../../services/storage/db';
import { SpeakButton } from '../../shared/components/SpeakButton';
import { HanziWriterPanel } from './HanziWriterPanel';
import { RadicalsStudyView } from './RadicalsStudyView';

interface WritingLabViewProps {
  onInspectHanzi: (word: { hanzi: string; pinyin?: string; meaning?: string }) => void;
}

interface ActiveWritingWord {
  hanzi: string;
  pinyin?: string;
  meaning?: string;
  partOfSpeech?: string;
  hskLevel?: number;
  example?: string;
  exampleMeaning?: string;
}

const TOTAL_HSK_COUNT = getLoadedHsk3Entries().length;

export function WritingLabView({ onInspectHanzi }: WritingLabViewProps) {
  const [labTab, setLabTab] = useState<'writer' | 'radicals'>('writer');
  const [inputText, setInputText] = useState('学习');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loadingExample, setLoadingExample] = useState(false);
  const [activeWord, setActiveWord] = useState<ActiveWritingWord>({
    hanzi: '学习',
    pinyin: 'xué xí',
    meaning: 'học tập',
    partOfSpeech: 'Động từ',
    hskLevel: 1,
    example: '我喜欢学习中文。',
    exampleMeaning: 'Tôi thích học tiếng Trung.',
  });

  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const exampleTokenRef = useRef(0);

  const savedVocabs = useLiveQuery(async () => {
    const all = await db.vocabs.toArray();
    return all.filter((v) => !v.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
  }, []);

  useEffect(() => {
    const handlePointerOutside = (e: PointerEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerOutside);
    return () => document.removeEventListener('pointerdown', handlePointerOutside);
  }, []);

  const suggestions = useMemo<DictionaryMatch[]>(() => {
    return searchDictionarySuggestions(inputText, savedVocabs ?? [], 12);
  }, [inputText, savedVocabs]);

  const selectWordWithOptionalOnlineExample = (word: ActiveWritingWord) => {
    const myToken = ++exampleTokenRef.current;
    setActiveWord(word);
    setLoadingExample(false);

    // Nếu từ chưa có sẵn câu ví dụ offline -> tự tìm thêm câu ví dụ khi có mạng
    if (!word.example && extractHanziChars(word.hanzi).length > 0) {
      setLoadingExample(true);
      void fetchOnlineExampleSentence(word.hanzi)
        .then((res) => {
          if (exampleTokenRef.current !== myToken) return;
          if (res?.example) {
            setActiveWord((prev) =>
              prev.hanzi === word.hanzi
                ? { ...prev, example: res.example, exampleMeaning: res.exampleMeaning }
                : prev,
            );
          }
        })
        .finally(() => {
          if (exampleTokenRef.current === myToken) {
            setLoadingExample(false);
          }
        });
    }
  };

  const handleSelectSuggestion = (item: DictionaryMatch) => {
    setInputText(item.hanzi);
    selectWordWithOptionalOnlineExample({
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      meaning: item.meaning,
      partOfSpeech: item.partOfSpeech,
      hskLevel: item.hskLevel,
      example: item.example,
      exampleMeaning: item.exampleMeaning,
    });
    setDropdownOpen(false);
  };

  const handleInspectInput = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (extractHanziChars(trimmed).length > 0) {
      const exact = lookupExactOffline(trimmed, savedVocabs ?? []);
      selectWordWithOptionalOnlineExample({
        hanzi: trimmed,
        pinyin: exact?.pinyin ?? autoGeneratePinyin(trimmed),
        meaning: exact?.meaning,
        partOfSpeech: exact?.partOfSpeech,
        hskLevel: exact?.hskLevel,
        example: exact?.example,
        exampleMeaning: exact?.exampleMeaning,
      });
      setDropdownOpen(false);
      return;
    }

    if (suggestions.length > 0) {
      handleSelectSuggestion(suggestions[0]);
    }
  };

  const formattedMeaning = useMemo(() => {
    if (!activeWord.meaning) return undefined;
    const extras: string[] = [];
    if (activeWord.partOfSpeech) extras.push(activeWord.partOfSpeech);
    if (activeWord.hskLevel) extras.push(`HSK ${activeWord.hskLevel}`);
    return extras.length > 0 ? `${activeWord.meaning} · ${extras.join(' · ')}` : activeWord.meaning;
  }, [activeWord.meaning, activeWord.partOfSpeech, activeWord.hskLevel]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {labTab === 'writer' ? 'Tra cứu & Tập viết chữ Hán' : 'Học 60 Bộ thủ cốt lõi (HSK 1–3)'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {labTab === 'writer' ? (
              <>
                Tra cứu trên Kho từ vựng &amp;{' '}
                <strong>{TOTAL_HSK_COUNT.toLocaleString('vi-VN')} từ HSK 3.0</strong>, giải mã chiết tự bộ thủ và tập viết 9.574 chữ offline.
              </>
            ) : (
              'Ghi nhớ 60 bộ thủ phổ biến nhất bằng bảng tra cứu, lật thẻ 3D và trắc nghiệm bộ thủ.'
            )}
          </p>
        </div>

        {/* Chuyển gọn 2 chế độ con ngay trong Tập viết (không thêm tab thứ 7 trên Mobile) */}
        <div className="grid shrink-0 grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setLabTab('writer')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              labTab === 'writer'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Viết &amp; Chiết tự
          </button>
          <button
            type="button"
            onClick={() => setLabTab('radicals')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              labTab === 'radicals'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Puzzle className="h-3.5 w-3.5" />
            Học 60 Bộ thủ
          </button>
        </div>
      </div>

      {labTab === 'radicals' ? (
        <RadicalsStudyView onInspectChar={onInspectHanzi} />
      ) : (
        <>

      {/* Ô tìm kiếm kèm danh sách gợi ý kiểu Hanzii */}
      <div ref={searchBoxRef} className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={inputText}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setInputText(e.target.value);
                setDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleInspectInput();
                if (e.key === 'Escape') setDropdownOpen(false);
              }}
              placeholder="Tìm theo chữ Hán, Pinyin (ni hao) hoặc nghĩa tiếng Việt..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-10 text-base outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {inputText && (
              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setDropdownOpen(false);
                }}
                aria-label="Xóa ô tìm kiếm"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleInspectInput}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
          >
            Xem nét
          </button>
        </div>

        {/* Dropdown gợi ý trực tiếp */}
        {dropdownOpen && inputText.trim().length > 0 && (
          <div className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            {suggestions.length > 0 ? (
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {suggestions.map((item) => (
                  <button
                    key={`${item.source}-${item.hanzi}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-sky-50/70"
                  >
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="font-hanzi text-xl font-bold text-slate-900">
                        {item.hanzi}
                      </span>
                      <span className="text-sm font-semibold text-sky-700">{item.pinyin}</span>
                      {item.partOfSpeech && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.partOfSpeech}
                        </span>
                      )}
                      <span className="truncate text-sm text-slate-600">— {item.meaning}</span>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.source === 'library'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.source === 'library' ? (
                        <>
                          <BookMarked className="h-3 w-3" />
                          Trong kho
                        </>
                      ) : item.hskLevel ? (
                        `HSK ${item.hskLevel}`
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          HSK
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            ) : extractHanziChars(inputText).length > 0 ? (
              <button
                type="button"
                onClick={handleInspectInput}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-slate-700 hover:bg-sky-50"
              >
                <span>
                  Xem nét trực tiếp cho chữ Hán:{' '}
                  <strong className="font-hanzi text-lg text-slate-900">{inputText.trim()}</strong>
                </span>
                <span className="text-xs font-semibold text-sky-700">Nhấn Enter →</span>
              </button>
            ) : (
              <div className="px-4 py-3 text-xs text-slate-500">
                Không có gợi ý khớp. Bạn có thể dán trực tiếp bất kỳ chữ Hán nào để xem nét offline (hỗ trợ 9.574 chữ Hán)!
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-6">
        <HanziWriterPanel
          text={activeWord.hanzi}
          pinyin={activeWord.pinyin}
          meaning={formattedMeaning}
          onSelectRelatedChar={(rel) => {
            const exact = lookupExactOffline(rel.hanzi, savedVocabs ?? []);
            setInputText(rel.hanzi);
            selectWordWithOptionalOnlineExample({
              hanzi: rel.hanzi,
              pinyin: exact?.pinyin ?? rel.pinyin,
              meaning: exact?.meaning ?? rel.meaning,
              partOfSpeech: exact?.partOfSpeech,
              hskLevel: exact?.hskLevel ?? rel.hskLevel,
              example: exact?.example,
              exampleMeaning: exact?.exampleMeaning,
            });
          }}
        />

        {activeWord.example ? (
          <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold tracking-wide text-sky-700 uppercase">
                  Câu ví dụ
                </p>
                <p className="font-hanzi text-base font-semibold text-slate-900">
                  {activeWord.example}
                </p>
                <p className="text-xs font-medium text-sky-700">
                  {autoGeneratePinyin(activeWord.example)}
                </p>
                {activeWord.exampleMeaning && (
                  <p className="text-xs text-slate-600">{activeWord.exampleMeaning}</p>
                )}
              </div>
              <SpeakButton text={activeWord.example} className="shrink-0" />
            </div>
          </div>
        ) : loadingExample ? (
          <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />
            Đang tìm câu ví dụ minh họa...
          </div>
        ) : null}
      </div>

      {savedVocabs && savedVocabs.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-700">
            Chọn nhanh 10 từ gần nhất trong Kho
          </h2>
          <div className="flex flex-wrap gap-2">
            {savedVocabs.slice(0, 10).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setInputText(v.hanzi);
                  selectWordWithOptionalOnlineExample({
                    hanzi: v.hanzi,
                    pinyin: v.pinyin,
                    meaning: v.meaning,
                    partOfSpeech: v.meta.partOfSpeech,
                    example: v.meta.example,
                    exampleMeaning: v.meta.exampleMeaning,
                  });
                  setDropdownOpen(false);
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition ${
                  activeWord.hanzi === v.hanzi
                    ? 'border-sky-400 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-200 hover:bg-slate-50'
                }`}
              >
                <span className="font-hanzi text-base font-bold">{v.hanzi}</span>
                <span className="text-xs text-slate-500">{v.meaning}</span>
              </button>
            ))}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
