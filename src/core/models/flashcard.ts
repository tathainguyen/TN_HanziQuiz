import type { VocabItem } from './vocab';

export type FlashcardFaceFormat =
  | 'hanzi'
  | 'pinyin'
  | 'meaning'
  | 'pinyin_meaning'
  | 'hanzi_pinyin'
  | 'hanzi_meaning';

export type FlashcardDirectionMode =
  | 'mixed'
  | 'hanzi_to_pinyin_meaning'
  | 'pinyin_meaning_to_hanzi'
  | 'hanzi_to_pinyin'
  | 'hanzi_to_meaning'
  | 'pinyin_to_hanzi'
  | 'pinyin_to_hanzi_meaning'
  | 'pinyin_to_meaning'
  | 'meaning_to_hanzi'
  | 'meaning_to_pinyin'
  | 'meaning_to_hanzi_pinyin';

export interface FlashcardDirectionMeta {
  id: FlashcardDirectionMode;
  label: string;
  shortLabel: string;
  description: string;
  frontFormat: FlashcardFaceFormat | 'mixed';
  backFormat: FlashcardFaceFormat | 'mixed';
  badge?: string;
}

export const FLASHCARD_DIRECTION_MODES: FlashcardDirectionMeta[] = [
  {
    id: 'mixed',
    label: 'Hỗn hợp ngẫu nhiên (Chống học vẹt)',
    shortLabel: 'Hỗn hợp ngẫu nhiên',
    description: 'Mỗi thẻ tự đổi ngẫu nhiên kiểu mặt trước giữa Hán, Pinyin, Nghĩa và Pinyin + Nghĩa',
    frontFormat: 'mixed',
    backFormat: 'mixed',
    badge: 'Đề xuất',
  },
  {
    id: 'hanzi_to_pinyin_meaning',
    label: 'Hán tự → Pinyin + Nghĩa',
    shortLabel: 'Hán → Pinyin + Nghĩa',
    description: 'Mặt trước hiện chữ Hán, lật ra xem Pinyin kèm nghĩa tiếng Việt',
    frontFormat: 'hanzi',
    backFormat: 'pinyin_meaning',
  },
  {
    id: 'pinyin_meaning_to_hanzi',
    label: 'Pinyin + Nghĩa → Hán tự',
    shortLabel: 'Pinyin + Nghĩa → Hán',
    description: 'Mặt trước hiện Pinyin kèm nghĩa Việt, lật ra đối chiếu mặt chữ Hán',
    frontFormat: 'pinyin_meaning',
    backFormat: 'hanzi',
    badge: 'Nhớ chữ Hán',
  },
  {
    id: 'hanzi_to_pinyin',
    label: 'Hán tự → Pinyin',
    shortLabel: 'Hán → Pinyin',
    description: 'Mặt trước hiện chữ Hán, lật ra kiểm tra cách đọc Pinyin',
    frontFormat: 'hanzi',
    backFormat: 'pinyin',
  },
  {
    id: 'hanzi_to_meaning',
    label: 'Hán tự → Nghĩa Việt',
    shortLabel: 'Hán → Nghĩa',
    description: 'Mặt trước hiện chữ Hán, lật ra kiểm tra nghĩa tiếng Việt',
    frontFormat: 'hanzi',
    backFormat: 'meaning',
  },
  {
    id: 'pinyin_to_hanzi',
    label: 'Pinyin → Hán tự',
    shortLabel: 'Pinyin → Hán',
    description: 'Mặt trước hiện Pinyin, lật ra kiểm tra chữ Hán tương ứng',
    frontFormat: 'pinyin',
    backFormat: 'hanzi',
  },
  {
    id: 'pinyin_to_hanzi_meaning',
    label: 'Pinyin → Hán tự + Nghĩa',
    shortLabel: 'Pinyin → Hán + Nghĩa',
    description: 'Mặt trước hiện Pinyin, lật ra xem chữ Hán kèm nghĩa tiếng Việt',
    frontFormat: 'pinyin',
    backFormat: 'hanzi_meaning',
  },
  {
    id: 'pinyin_to_meaning',
    label: 'Pinyin → Nghĩa Việt',
    shortLabel: 'Pinyin → Nghĩa',
    description: 'Mặt trước hiện Pinyin, lật ra kiểm tra nghĩa tiếng Việt',
    frontFormat: 'pinyin',
    backFormat: 'meaning',
  },
  {
    id: 'meaning_to_hanzi',
    label: 'Nghĩa Việt → Hán tự',
    shortLabel: 'Nghĩa → Hán',
    description: 'Mặt trước hiện nghĩa tiếng Việt, lật ra đối chiếu chữ Hán',
    frontFormat: 'meaning',
    backFormat: 'hanzi',
  },
  {
    id: 'meaning_to_pinyin',
    label: 'Nghĩa Việt → Pinyin',
    shortLabel: 'Nghĩa → Pinyin',
    description: 'Mặt trước hiện nghĩa tiếng Việt, lật ra kiểm tra Pinyin',
    frontFormat: 'meaning',
    backFormat: 'pinyin',
  },
  {
    id: 'meaning_to_hanzi_pinyin',
    label: 'Nghĩa Việt → Hán tự + Pinyin',
    shortLabel: 'Nghĩa → Hán + Pinyin',
    description: 'Mặt trước hiện nghĩa tiếng Việt, lật ra xem chữ Hán kèm Pinyin',
    frontFormat: 'meaning',
    backFormat: 'hanzi_pinyin',
  },
];

export interface FlashcardConfig {
  mode: FlashcardDirectionMode;
  shuffleCards: boolean;
  cardCount: number | 'all';
  onlyForgottenVocabs?: VocabItem[];
}

export interface FlashcardItem {
  id: string;
  vocab: VocabItem;
  frontFormat: FlashcardFaceFormat;
  backFormat: FlashcardFaceFormat;
  /** Cho phép phát âm ngay ở mặt trước nếu mặt trước có Chữ Hán hoặc Pinyin (ẩn khi chỉ có Nghĩa). */
  frontAllowAudio: boolean;
}

export interface FlashcardReviewRecord {
  cardId: string;
  vocabId: string;
  known: boolean;
  reviewedAt: number;
}

export interface FlashcardSessionResult {
  total: number;
  known: number;
  forgotten: number;
  accuracy: number;
  durationMs: number;
  records: FlashcardReviewRecord[];
  forgottenVocabs: VocabItem[];
}
