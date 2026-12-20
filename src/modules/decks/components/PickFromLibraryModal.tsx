import { Check, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { isVocabInDeck, type VocabItem } from '../../../core/models/vocab';
import { matchesVocabQuery } from '../../../core/utils/chinese';
import { Modal } from '../../../shared/components/Modal';

interface PickFromLibraryModalProps {
  open: boolean;
  onClose: () => void;
  deckId: string;
  deckName: string;
  allVocabs: VocabItem[];
  onConfirm: (vocabIds: string[]) => Promise<void>;
}

export function PickFromLibraryModal({
  open,
  onClose,
  deckId,
  deckName,
  allVocabs,
  onConfirm,
}: PickFromLibraryModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIds([]);
    }
  }, [open, deckId]);

  const filtered = useMemo(() => {
    return allVocabs.filter((v) =>
      matchesVocabQuery(
        {
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          meaning: v.meaning,
          partOfSpeech: v.meta.partOfSpeech,
          sinoVietnamese: v.meta.sinoVietnamese,
        },
        query,
      ),
    );
  }, [allVocabs, query]);

  const selectableFiltered = useMemo(
    () => filtered.filter((v) => !isVocabInDeck(v, deckId)),
    [filtered, deckId],
  );

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSelectAllVisible = () => {
    const ids = selectableFiltered.map((v) => v.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleConfirm = async () => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    try {
      await onConfirm(selectedIds);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Chọn từ từ Kho vào "${deckName}"`}
      subtitle="Tìm theo Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt và đánh dấu các từ muốn thêm"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm từ trong Kho (Hán, Pinyin, Nghĩa)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAllVisible}
              disabled={selectableFiltered.length === 0}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
            >
              Chọn tất cả ({selectableFiltered.length})
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                Bỏ chọn
              </button>
            )}
          </div>
        </div>

        <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Không tìm thấy từ phù hợp trong Kho từ vựng.
            </div>
          ) : (
            filtered.map((item) => {
              const alreadyInDeck = isVocabInDeck(item, deckId);
              const checked = alreadyInDeck || selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={alreadyInDeck}
                  onClick={() => toggleId(item.id)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition ${
                    alreadyInDeck
                      ? 'cursor-default bg-slate-50/80 opacity-60'
                      : checked
                        ? 'bg-sky-50/70'
                        : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-hanzi text-lg font-bold text-slate-900">
                        {item.hanzi}
                      </span>
                      <span className="text-xs font-semibold text-sky-700">{item.pinyin}</span>
                      {item.meta.partOfSpeech && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.meta.partOfSpeech}
                        </span>
                      )}
                      <span className="text-sm text-slate-600">— {item.meaning}</span>
                    </div>
                  </div>

                  {alreadyInDeck ? (
                    <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      Đã có trong bộ
                    </span>
                  ) : (
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-500">
            Đã chọn thêm: <strong className="text-sky-700">{selectedIds.length}</strong> từ
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={saving || selectedIds.length === 0}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
            >
              {saving ? 'Đang thêm...' : `Thêm ${selectedIds.length} từ vào bộ`}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
