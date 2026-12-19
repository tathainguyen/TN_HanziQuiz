import { Sparkles } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  getVocabDeckIds,
  type CreateVocabInput,
  type Deck,
  type VocabItem,
} from '../../../core/models/vocab';
import { autoGeneratePinyin, convertNumberedPinyin } from '../../../core/utils/chinese';
import { Modal } from '../../../shared/components/Modal';

interface VocabFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Nếu truyền deckId -> mặc định gắn từ mới vào bộ này. Nếu bỏ trống -> lưu vào Kho từ vựng (cho phép chọn bộ tùy chọn). */
  deckId?: string;
  availableDecks?: Deck[];
  editingItem?: VocabItem | null;
  onSubmit: (input: CreateVocabInput) => Promise<void>;
}

export function VocabFormModal({
  open,
  onClose,
  deckId,
  availableDecks,
  editingItem,
  onSubmit,
}: VocabFormModalProps) {
  const [hanzi, setHanzi] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [meaning, setMeaning] = useState('');
  const [sinoVietnamese, setSinoVietnamese] = useState('');
  const [example, setExample] = useState('');
  const [exampleMeaning, setExampleMeaning] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setHanzi(editingItem?.hanzi ?? '');
      setPinyin(editingItem?.pinyin ?? '');
      setMeaning(editingItem?.meaning ?? '');
      setSinoVietnamese(editingItem?.meta.sinoVietnamese ?? '');
      setExample(editingItem?.meta.example ?? '');
      setExampleMeaning(editingItem?.meta.exampleMeaning ?? '');
      setNotes(editingItem?.meta.notes ?? '');
      if (editingItem) {
        setSelectedDeckIds(getVocabDeckIds(editingItem));
      } else {
        setSelectedDeckIds(deckId ? [deckId] : []);
      }
    }
  }, [open, editingItem, deckId]);

  const handleHanziChange = (val: string) => {
    setHanzi(val);
    if (!editingItem && !pinyin.trim()) {
      const auto = autoGeneratePinyin(val);
      if (auto) setPinyin(auto);
    }
  };

  const handleAutoFillPinyin = () => {
    const auto = autoGeneratePinyin(hanzi);
    if (auto) setPinyin(auto);
  };

  const handlePinyinChange = (val: string) => {
    setPinyin(convertNumberedPinyin(val));
  };

  const toggleDeck = (id: string) => {
    setSelectedDeckIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!hanzi.trim() || !meaning.trim()) return;
    setSaving(true);
    try {
      const finalDeckIds =
        availableDecks && availableDecks.length > 0
          ? selectedDeckIds
          : editingItem
            ? getVocabDeckIds(editingItem)
            : deckId
              ? [deckId]
              : [];

      await onSubmit({
        deckId: finalDeckIds[0] ?? '',
        deckIds: finalDeckIds,
        hanzi: hanzi.trim(),
        pinyin: (pinyin.trim() || autoGeneratePinyin(hanzi)).trim(),
        meaning: meaning.trim(),
        sinoVietnamese: sinoVietnamese.trim() || undefined,
        example: example.trim() || undefined,
        examplePinyin: example.trim() ? autoGeneratePinyin(example) || undefined : undefined,
        exampleMeaning: exampleMeaning.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingItem ? 'Sửa từ vựng' : 'Thêm từ vựng mới'}
      subtitle="Mẹo: Gõ số thanh điệu như ni3 hao3 sẽ tự động đổi thành nǐ hǎo"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Chữ Hán (Hanzi) <span className="text-sky-600">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={hanzi}
              onChange={(e) => handleHanziChange(e.target.value)}
              placeholder="Ví dụ: 学习"
              className="font-hanzi w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xl outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">Pinyin</label>
              <button
                type="button"
                onClick={handleAutoFillPinyin}
                disabled={!hanzi.trim()}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium text-sky-600 transition hover:bg-sky-50 disabled:opacity-40"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tự điền
              </button>
            </div>
            <input
              type="text"
              value={pinyin}
              onChange={(e) => handlePinyinChange(e.target.value)}
              placeholder="Ví dụ: xué xí (hoặc xue2 xi2)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Nghĩa tiếng Việt <span className="text-sky-600">*</span>
          </label>
          <input
            type="text"
            required
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            placeholder="Ví dụ: học tập"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>

        {availableDecks && availableDecks.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-600">
              Gắn vào bộ từ <span className="text-xs text-slate-400">(không bắt buộc)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableDecks.map((d) => {
                const active = selectedDeckIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDeck(d.id)}
                    className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-sky-500 bg-sky-50 text-sky-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-600">
              Âm Hán Việt <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={sinoVietnamese}
              onChange={(e) => setSinoVietnamese(e.target.value)}
              placeholder="Ví dụ: học tập"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-600">
              Ghi chú nhớ nhanh <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bộ thủ, mẹo nhớ..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-600">
              Câu ví dụ (Chữ Hán) <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="Ví dụ: 我喜欢学习中文。"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
            {example.trim() && (
              <p className="mt-1 text-[11px] font-medium text-sky-700">
                Pinyin tự động: {autoGeneratePinyin(example)}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-600">
              Nghĩa câu ví dụ <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={exampleMeaning}
              onChange={(e) => setExampleMeaning(e.target.value)}
              placeholder="Ví dụ: Tôi thích học tiếng Trung."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving || !hanzi.trim() || !meaning.trim()}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Thêm từ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
