import { Check, Edit3, Lightbulb, Puzzle, Save, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  decomposeHanziChar,
  type HanziComponentPart,
  type RelatedHskChar,
} from '../../services/hanzi/hanziDecomposition';
import { useCharMnemonic } from '../../services/storage/charStudyStore';

interface HanziDecompositionCardProps {
  char: string;
  onSelectRelatedChar?: (item: RelatedHskChar) => void;
}

function getRoleBadge(role: HanziComponentPart['role']): { label: string; className: string } | null {
  switch (role) {
    case 'semantic':
      return { label: 'Chỉ Ý', className: 'bg-sky-100 text-sky-800' };
    case 'phonetic':
      return { label: 'Chỉ Âm', className: 'bg-emerald-100 text-emerald-800' };
    case 'radical':
      return { label: 'Bộ thủ', className: 'bg-sky-50 text-sky-700' };
    default:
      return null;
  }
}

export function HanziDecompositionCard({
  char,
  onSelectRelatedChar,
}: HanziDecompositionCardProps) {
  const info = useMemo(() => decomposeHanziChar(char), [char]);
  const [savedMnemonic, setSavedMnemonic] = useCharMnemonic(char);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setEditing(false);
    setDraft(savedMnemonic);
    setJustSaved(false);
  }, [char, savedMnemonic]);

  if (!info) return null;

  const handleSaveMnemonic = () => {
    setSavedMnemonic(draft);
    setEditing(false);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/50 to-white p-4">
      {/* Tiêu đề + Nhãn loại chữ & bố cục */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Puzzle className="h-4 w-4 text-sky-600" />
          Giải mã &amp; Chiết tự chữ &ldquo;{info.char}&rdquo;
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              info.etymologyType === 'pictophonetic'
                ? 'bg-sky-100 text-sky-800'
                : info.etymologyType === 'ideographic'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {info.etymologyLabel}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {info.layoutSymbol ? `${info.layoutSymbol} ` : ''}
            {info.layoutLabel}
          </span>
        </div>
      </div>

      {/* Công thức ghép bộ thủ / thành phần */}
      {info.parts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {info.parts.map((part, idx) => {
            const badge = getRoleBadge(part.role);
            return (
              <div key={`${part.symbol}-${idx}`} className="flex items-center gap-1.5">
                {idx > 0 && <span className="text-sm font-bold text-slate-400">+</span>}
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
                  <span className="font-hanzi text-xl leading-none font-bold text-slate-900">
                    {part.symbol}
                  </span>
                  <div className="flex flex-col leading-tight">
                    {part.pinyin && (
                      <span className="text-[11px] font-bold text-emerald-700">{part.pinyin}</span>
                    )}
                    {part.meaning && (
                      <span className="text-[11px] font-medium text-slate-600">{part.meaning}</span>
                    )}
                  </div>
                  {badge && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Giải thích tự động tiếng Việt */}
      {info.explanationVi && (
        <p className="text-xs leading-relaxed text-slate-600">{info.explanationVi}</p>
      )}

      {/* Chữ cùng gốc âm hoặc cùng bộ thủ trong HSK 1–3 */}
      {info.relatedChars.length > 0 && info.relatedTitle && (
        <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
          <p className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
            <Sparkles className="h-3 w-3 text-sky-600" />
            {info.relatedTitle}:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {info.relatedChars.map((item) => (
              <button
                key={item.hanzi}
                type="button"
                onClick={() => onSelectRelatedChar?.(item)}
                disabled={!onSelectRelatedChar}
                className="inline-flex items-baseline gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs transition hover:border-sky-300 hover:bg-sky-50 disabled:cursor-default"
              >
                <span className="font-hanzi text-sm font-bold text-slate-900">{item.hanzi}</span>
                <span className="font-semibold text-sky-700">{item.pinyin}</span>
                <span className="max-w-[110px] truncate text-slate-500">{item.meaning}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mẹo liên tưởng cá nhân lưu theo từng chữ đơn (đồng bộ theo file JSON sao lưu) */}
      <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[11px] font-bold text-sky-800">
            <Lightbulb className="h-3.5 w-3.5 text-sky-600" />
            Mẹo liên tưởng của tôi cho chữ &ldquo;{info.char}&rdquo;
          </span>
          {justSaved && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
              <Check className="h-3 w-3" /> Đã lưu
            </span>
          )}
        </div>

        {savedMnemonic && !editing ? (
          <div className="flex items-start justify-between gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-3 py-2">
            <p className="text-xs leading-relaxed font-medium text-slate-700">{savedMnemonic}</p>
            <button
              type="button"
              onClick={() => {
                setDraft(savedMnemonic);
                setEditing(true);
              }}
              className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-white hover:text-sky-700"
              title="Sửa mẹo liên tưởng"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveMnemonic();
                }
              }}
              placeholder={`Tự ghi câu chuyện liên tưởng để nhớ chữ "${info.char}"...`}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
            <button
              type="button"
              onClick={handleSaveMnemonic}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <Save className="h-3.5 w-3.5" />
              Lưu
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
