import { useEffect, useState, type FormEvent } from 'react';
import { DECK_COLORS, type CreateDeckInput, type Deck } from '../../../core/models/vocab';
import { Modal } from '../../../shared/components/Modal';

interface DeckModalProps {
  open: boolean;
  onClose: () => void;
  editingDeck?: Deck | null;
  onSubmit: (input: CreateDeckInput) => Promise<void>;
}

export function DeckModal({ open, onClose, editingDeck, onSubmit }: DeckModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<string>(DECK_COLORS[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editingDeck?.name ?? '');
      setDescription(editingDeck?.description ?? '');
      setColor(editingDeck?.color ?? DECK_COLORS[0]);
    }
  }, [open, editingDeck]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit({ name, description, color });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingDeck ? 'Chỉnh sửa bộ từ vựng' : 'Tạo bộ từ vựng mới'}
      subtitle="Phân loại từ vựng theo bài học, chủ đề hoặc cấp độ HSK"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Tên bộ từ <span className="text-sky-600">*</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ví dụ: HSK 1 - Bài 2, 20 từ giao tiếp..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">Mô tả ngắn</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ghi chú nội dung hoặc mục tiêu của bộ từ này..."
            className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Sắc xanh thẻ</label>
          <div className="flex flex-wrap gap-2.5">
            {DECK_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-8 w-8 rounded-full transition ${
                  color === c
                    ? 'scale-110 ring-2 ring-slate-800 ring-offset-2'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Chọn màu ${c}`}
              />
            ))}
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
            disabled={saving || !name.trim()}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : editingDeck ? 'Lưu thay đổi' : 'Tạo bộ từ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
