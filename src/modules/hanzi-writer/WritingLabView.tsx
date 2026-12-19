import { BookMarked, Search, Sparkles, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  autoGeneratePinyin,
  extractHanziChars,
  matchesVocabQuery,
} from '../../core/utils/chinese';
import { COMMON_HANZI_DICT } from '../../services/seed/commonHanziDict';
import { db } from '../../services/storage/db';
import { HanziWriterPanel } from './HanziWriterPanel';

interface SuggestionItem {
  hanzi: string;
  pinyin: string;
  meaning: string;
  sinoVietnamese?: string;
  source: 'library' | 'dict';
}

export function WritingLabView() {
  const [inputText, setInputText] = useState('学习');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeWord, setActiveWord] = useState<{
    hanzi: string;
    pinyin?: string;
    meaning?: string;
  }>({
    hanzi: '学习',
    pinyin: 'xué xí',
    meaning: 'học tập',
  });

  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const savedVocabs = useLiveQuery(async () => {
    const all = await db.vocabs.toArray();
    return all.filter((v) => !v.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
  }, []);

  // Đóng danh sách gợi ý khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Gợi ý trực tiếp giống Hanzii: tìm theo Chữ Hán, Pinyin (có/không dấu/không cách) hoặc Nghĩa tiếng Việt
  const suggestions = useMemo<SuggestionItem[]>(() => {
    const q = inputText.trim();
    if (!q) return [];

    const results: SuggestionItem[] = [];
    const seen = new Set<string>();

    for (const v of savedVocabs ?? []) {
      if (
        matchesVocabQuery(
          {
            hanzi: v.hanzi,
            pinyin: v.pinyin,
            meaning: v.meaning,
            sinoVietnamese: v.meta.sinoVietnamese,
          },
          q,
        )
      ) {
        if (!seen.has(v.hanzi)) {
          seen.add(v.hanzi);
          results.push({
            hanzi: v.hanzi,
            pinyin: v.pinyin,
            meaning: v.meaning,
            sinoVietnamese: v.meta.sinoVietnamese,
            source: 'library',
          });
        }
      }
      if (results.length >= 10) break;
    }

    if (results.length < 10) {
      for (const entry of COMMON_HANZI_DICT) {
        if (seen.has(entry.hanzi)) continue;
        if (matchesVocabQuery(entry, q)) {
          seen.add(entry.hanzi);
          results.push({
            hanzi: entry.hanzi,
            pinyin: entry.pinyin,
            meaning: entry.meaning,
            sinoVietnamese: entry.sinoVietnamese,
            source: 'dict',
          });
        }
        if (results.length >= 10) break;
      }
    }

    return results;
  }, [inputText, savedVocabs]);

  const handleSelectSuggestion = (item: SuggestionItem) => {
    setInputText(item.hanzi);
    setActiveWord({
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      meaning: item.meaning,
    });
    setDropdownOpen(false);
  };

  const handleInspectInput = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    // Nếu người dùng nhập chữ Hán trực tiếp -> xem ngay chữ Hán đó
    if (extractHanziChars(trimmed).length > 0) {
      const exactLib = savedVocabs?.find((v) => v.hanzi === trimmed);
      const exactDict = COMMON_HANZI_DICT.find((d) => d.hanzi === trimmed);
      setActiveWord({
        hanzi: trimmed,
        pinyin: exactLib?.pinyin ?? exactDict?.pinyin ?? autoGeneratePinyin(trimmed),
        meaning: exactLib?.meaning ?? exactDict?.meaning,
      });
      setDropdownOpen(false);
      return;
    }

    // Nếu người dùng nhập Pinyin hoặc Nghĩa tiếng Việt -> chọn ngay gợi ý đầu tiên khớp nhất
    if (suggestions.length > 0) {
      handleSelectSuggestion(suggestions[0]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Tra cứu & Tập viết chữ Hán
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Nhập <strong>Chữ Hán</strong>, <strong>Pinyin</strong> (vd: <code>ni hao</code>, <code>xuexi</code>) hoặc <strong>Nghĩa tiếng Việt</strong> (vd: <code>cảm ơn</code>, <code>uống nước</code>) để xem nét và tập viết.
        </p>
      </div>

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
              placeholder="Tìm theo chữ Hán, Pinyin hoặc nghĩa tiếng Việt..."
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
                    <div className="flex min-w-0 items-baseline gap-2.5">
                      <span className="font-hanzi text-xl font-bold text-slate-900">
                        {item.hanzi}
                      </span>
                      <span className="text-sm font-semibold text-sky-700">{item.pinyin}</span>
                      <span className="truncate text-sm text-slate-600">— {item.meaning}</span>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.source === 'library'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.source === 'library' ? (
                        <>
                          <BookMarked className="h-3 w-3" />
                          Trong kho
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          Gợi ý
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
                Không có gợi ý khớp trong kho từ hoặc từ điển cơ bản. Bạn có thể dán trực tiếp chữ Hán để xem nét bất kỳ chữ nào!
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-6">
        <HanziWriterPanel
          text={activeWord.hanzi}
          pinyin={activeWord.pinyin}
          meaning={activeWord.meaning}
        />
      </div>

      {savedVocabs && savedVocabs.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-700">Chọn nhanh từ trong Kho từ vựng</h2>
          <div className="flex flex-wrap gap-2">
            {savedVocabs.slice(0, 24).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setInputText(v.hanzi);
                  setActiveWord({ hanzi: v.hanzi, pinyin: v.pinyin, meaning: v.meaning });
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
    </div>
  );
}
