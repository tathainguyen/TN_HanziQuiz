import { BookMarked, FileSpreadsheet, FolderPlus, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { DECK_COLORS, type CreateDeckInput, type Deck } from '../../../core/models/vocab';
import { Modal } from '../../../shared/components/Modal';

export type PostCreateDeckAction = 'pick_library' | 'add_manual' | 'bulk_import' | 'none';

interface DeckModalProps {
  open: boolean;
  onClose: () => void;
  editingDeck?: Deck | null;
  libraryWordCount?: number;
  onSubmit: (input: CreateDeckInput, nextAction: PostCreateDeckAction) => Promise<void>;
}

const POST_CREATE_OPTIONS: Array<{
  id: PostCreateDeckAction;
  label: string;
  desc: string;
  icon: typeof BookMarked;
}> = [
  {
    id: 'pick_library',
    label: 'Chọn từ Kho từ vựng',
    desc: 'Chọn nhanh các từ đã có trong Kho',
    icon: BookMarked,
  },
  {
    id: 'add_manual',
    label: 'Thêm từ thủ công',
    desc: 'Nhập từng từ Hán – Pinyin – Nghĩa',
    icon: Plus,
  },
  {
    id: 'bulk_import',
    label: 'Nhập hàng loạt',
    desc: 'Dán danh sách 20+ từ cùng lúc',
    icon: FileSpreadsheet,
  },
  {
    id: 'none',
    label: 'Tạo bộ trống trước',
    desc: 'Vào bộ rồi thêm từ sau',
    icon: FolderPlus,
  },
];

export function DeckModal({
  open,
  onClose,
  editingDeck,
  libraryWordCount = 0,
  onSubmit,
}: DeckModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<string>(DECK_COLORS[0]);
  const [nextAction, setNextAction] = useState<PostCreateDeckAction>('pick_library');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editingDeck?.name ?? '');
      setDescription(editingDeck?.description ?? '');
      setColor(editingDeck?.color ?? DECK_COLORS[0]);
      setNextAction(libraryWordCount > 0 ? 'pick_library' : 'add_manual');
    }
  }, [open, editingDeck, libraryWordCount]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit({ name, description, color }, editingDeck ? 'none' : nextAction);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingDeck ? 'Chỉnh sửa bộ từ' : 'Tạo bộ từ mới'}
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
          <label className="mb-2 block text-sm font-semibold text-slate-700">Sắc màu thẻ</label>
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

        {!editingDeck && (
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Cách thêm từ vào bộ sau khi tạo
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {POST_CREATE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = nextAction === opt.id;
                const disabled = opt.id === 'pick_library' && libraryWordCount === 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setNextAction(opt.id)}
                    className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    } disabled:cursor-not-allowed disabled:opacity-45`}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? 'text-sky-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{opt.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {opt.id === 'pick_library'
                          ? `${libraryWordCount} từ có sẵn trong Kho`
                          : opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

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
