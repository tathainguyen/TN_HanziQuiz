import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Modal } from '../../shared/components/Modal';
import { HanziWriterPanel } from './HanziWriterPanel';

interface HanziModalWord {
  hanzi: string;
  pinyin?: string;
  meaning?: string;
}

interface HanziWriterModalProps {
  word: HanziModalWord | null;
  onClose: () => void;
}

export function HanziWriterModal({ word, onClose }: HanziWriterModalProps) {
  const [relatedWord, setRelatedWord] = useState<HanziModalWord | null>(null);

  useEffect(() => {
    setRelatedWord(null);
  }, [word]);

  const activeWord = relatedWord ?? word;

  return (
    <Modal
      open={Boolean(word)}
      onClose={onClose}
      title="Xem cách viết & Giải mã chữ Hán"
      subtitle="Hỗ trợ tách chữ đơn, tô màu bộ thủ, chiết tự liên tưởng và tập viết trực tiếp"
      maxWidthClass="max-w-2xl"
    >
      {activeWord && (
        <div className="space-y-3">
          {relatedWord && word && (
            <button
              type="button"
              onClick={() => setRelatedWord(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại từ gốc: {word.hanzi}
            </button>
          )}
          <HanziWriterPanel
            text={activeWord.hanzi}
            pinyin={activeWord.pinyin}
            meaning={activeWord.meaning}
            compact
            onSelectRelatedChar={(item) =>
              setRelatedWord({
                hanzi: item.hanzi,
                pinyin: item.pinyin,
                meaning: item.meaning,
              })
            }
          />
        </div>
      )}
    </Modal>
  );
}
