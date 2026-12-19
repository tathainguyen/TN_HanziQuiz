import { CheckCircle2, ClipboardPaste, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CreateVocabInput } from '../../../core/models/vocab';
import { parseBulkVocabText } from '../../../core/utils/chinese';
import { Modal } from '../../../shared/components/Modal';

interface BulkImportModalProps {
  open: boolean;
  onClose: () => void;
  /** Nếu truyền deckId -> nhập vào bộ đó (đồng thời có trong Kho). Nếu để trống -> nhập thẳng vào Kho từ vựng. */
  deckId?: string;
  onImport: (inputs: CreateVocabInput[]) => Promise<void>;
}

const SAMPLE_TEXT = `你好 | ni3 hao3 | xin chào | nhĩ hảo
谢谢 | xie4 xie | cảm ơn | tạ tạ
苹果 | quả táo
咖啡 | kā fēi | cà phê`;

export function BulkImportModal({ open, onClose, deckId, onImport }: BulkImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);

  const parsedRows = useMemo(() => parseBulkVocabText(rawText), [rawText]);

  const handleImport = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    try {
      const deckIds = deckId ? [deckId] : [];
      await onImport(
        parsedRows.map((row) => ({
          deckId: deckIds[0] ?? '',
          deckIds,
          hanzi: row.hanzi,
          pinyin: row.pinyin,
          meaning: row.meaning,
          sinoVietnamese: row.sinoVietnamese,
        })),
      );
      setRawText('');
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nhập nhanh hàng loạt (20+ từ cùng lúc)"
      subtitle="Dán trực tiếp từ Notepad, Excel hoặc Google Sheets"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div className="space-y-1">
              <p className="font-semibold">Định dạng linh hoạt (mỗi dòng 1 từ):</p>
              <p>
                • <strong>3 cột:</strong> <code>Chữ Hán | Pinyin | Nghĩa</code> (hỗ trợ dấu <code>|</code>, <code>Tab</code> từ Excel, <code>;</code> hoặc <code>,</code>)
              </p>
              <p>
                • <strong>2 cột (siêu nhanh):</strong> <code>Chữ Hán | Nghĩa</code> — app sẽ <strong>tự động điền Pinyin</strong>!
              </p>
              <p>
                • Hỗ trợ gõ thanh điệu số (<code>ni3 hao3</code> → <code>nǐ hǎo</code>).
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-700">Danh sách từ vựng</label>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_TEXT)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              Điền mẫu thử
            </button>
          </div>
          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`你好 | nǐ hǎo | xin chào\n学习 | xué xí | học tập\n朋友 | bạn bè (tự điền Pinyin)`}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>

        {parsedRows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Nhận diện thành công {parsedRows.length} từ vựng:
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Chữ Hán</th>
                    <th className="px-3 py-2">Pinyin</th>
                    <th className="px-3 py-2">Nghĩa tiếng Việt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedRows.map((row, idx) => (
                    <tr key={`${row.hanzi}-${idx}`} className="bg-white">
                      <td className="px-3 py-1.5 text-slate-400">{idx + 1}</td>
                      <td className="font-hanzi px-3 py-1.5 text-base font-semibold text-slate-900">
                        {row.hanzi}
                      </td>
                      <td className="px-3 py-1.5 font-medium text-sky-700">{row.pinyin}</td>
                      <td className="px-3 py-1.5 text-slate-700">{row.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            type="button"
            onClick={handleImport}
            disabled={importing || parsedRows.length === 0}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            {importing
              ? 'Đang nhập...'
              : deckId
                ? `Nhập ${parsedRows.length} từ vào bộ`
                : `Nhập ${parsedRows.length} từ vào Kho`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
