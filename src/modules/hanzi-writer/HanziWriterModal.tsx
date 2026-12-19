import { Modal } from '../../shared/components/Modal';
import { HanziWriterPanel } from './HanziWriterPanel';

interface HanziWriterModalProps {
  word: { hanzi: string; pinyin?: string; meaning?: string } | null;
  onClose: () => void;
}

export function HanziWriterModal({ word, onClose }: HanziWriterModalProps) {
  return (
    <Modal
      open={Boolean(word)}
      onClose={onClose}
      title="Xem cách viết & Tập viết chữ Hán"
      subtitle="Hỗ trợ tách từng chữ đơn, tô màu bộ thủ và tập viết trực tiếp trên màn hình"
      maxWidthClass="max-w-2xl"
    >
      {word && (
        <HanziWriterPanel
          text={word.hanzi}
          pinyin={word.pinyin}
          meaning={word.meaning}
          compact
        />
      )}
    </Modal>
  );
}
