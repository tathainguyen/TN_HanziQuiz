import { Search } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { autoGeneratePinyin } from '../../core/utils/chinese';
import { db } from '../../services/storage/db';
import { HanziWriterPanel } from './HanziWriterPanel';

export function WritingLabView() {
  const [inputText, setInputText] = useState('学习');
  const [activeWord, setActiveWord] = useState<{
    hanzi: string;
    pinyin?: string;
    meaning?: string;
  }>({
    hanzi: '学习',
    pinyin: 'xué xí',
    meaning: 'học tập',
  });

  const savedVocabs = useLiveQuery(async () => {
    const all = await db.vocabs.toArray();
    return all.filter((v) => !v.deletedAt).slice(0, 24);
  }, []);

  const handleInspectInput = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    const matched = savedVocabs?.find((v) => v.hanzi === trimmed);
    setActiveWord({
      hanzi: trimmed,
      pinyin: matched?.pinyin ?? autoGeneratePinyin(trimmed),
      meaning: matched?.meaning,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Tra nét & Tập viết chữ Hán
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Nhập bất kỳ chữ Hán hoặc từ ghép nào để xem thứ tự nét giống Hanzii và luyện viết ngay trên màn hình.
        </p>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleInspectInput();
            }}
            placeholder="Nhập chữ Hán bất kỳ, ví dụ: 你好, 谢谢, 中国..."
            className="font-hanzi w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-lg outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>
        <button
          type="button"
          onClick={handleInspectInput}
          className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
        >
          Xem nét
        </button>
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
          <h2 className="text-sm font-bold text-slate-700">Chọn nhanh từ trong kho từ vựng của bạn</h2>
          <div className="flex flex-wrap gap-2">
            {savedVocabs.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setInputText(v.hanzi);
                  setActiveWord({ hanzi: v.hanzi, pinyin: v.pinyin, meaning: v.meaning });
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
