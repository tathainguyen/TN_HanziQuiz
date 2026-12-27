import type { VocabItem } from './vocab';

export type CardField = 'hanzi' | 'pinyin' | 'meaning';

export type AnswerFormat =
  | 'hanzi'
  | 'pinyin'
  | 'meaning'
  | 'pinyin_meaning'
  | 'hanzi_pinyin'
  | 'hanzi_meaning';

export type QuizDirectionMode =
  | 'hanzi_to_pinyin_meaning'
  | 'hanzi_to_pinyin'
  | 'hanzi_to_meaning'
  | 'pinyin_to_hanzi'
  | 'pinyin_to_hanzi_meaning'
  | 'pinyin_to_meaning'
  | 'meaning_to_hanzi'
  | 'meaning_to_pinyin'
  | 'meaning_to_hanzi_pinyin'
  | 'mixed';

export interface QuizDirectionMeta {
  id: QuizDirectionMode;
  label: string;
  shortLabel: string;
  description: string;
  promptField: CardField | 'mixed';
  answerFormat: AnswerFormat | 'mixed';
  group: 'hanzi' | 'pinyin' | 'meaning' | 'mixed';
}

export const QUIZ_DIRECTION_MODES: QuizDirectionMeta[] = [
  {
    id: 'mixed',
    label: 'Hỗn hợp ngẫu nhiên (Chống học vẹt)',
    shortLabel: 'Hỗn hợp ngẫu nhiên',
    description: 'Mỗi câu tự đổi ngẫu nhiên kiểu hỏi giữa Hán tự, Pinyin và Nghĩa',
    promptField: 'mixed',
    answerFormat: 'mixed',
    group: 'mixed',
  },
  {
    id: 'hanzi_to_pinyin_meaning',
    label: 'Hán tự → Pinyin + Nghĩa',
    shortLabel: 'Hán → Pinyin + Nghĩa',
    description: 'Hiện chữ Hán, chọn đúng Pinyin kèm nghĩa tiếng Việt',
    promptField: 'hanzi',
    answerFormat: 'pinyin_meaning',
    group: 'hanzi',
  },
  {
    id: 'hanzi_to_pinyin',
    label: 'Hán tự → Pinyin',
    shortLabel: 'Hán → Pinyin',
    description: 'Hiện chữ Hán, chọn đúng cách đọc Pinyin',
    promptField: 'hanzi',
    answerFormat: 'pinyin',
    group: 'hanzi',
  },
  {
    id: 'hanzi_to_meaning',
    label: 'Hán tự → Nghĩa Việt',
    shortLabel: 'Hán → Nghĩa',
    description: 'Hiện chữ Hán, chọn đúng nghĩa tiếng Việt',
    promptField: 'hanzi',
    answerFormat: 'meaning',
    group: 'hanzi',
  },
  {
    id: 'pinyin_to_hanzi',
    label: 'Pinyin → Hán tự',
    shortLabel: 'Pinyin → Hán',
    description: 'Hiện Pinyin, chọn đúng chữ Hán tương ứng',
    promptField: 'pinyin',
    answerFormat: 'hanzi',
    group: 'pinyin',
  },
  {
    id: 'pinyin_to_hanzi_meaning',
    label: 'Pinyin → Hán tự + Nghĩa',
    shortLabel: 'Pinyin → Hán + Nghĩa',
    description: 'Hiện Pinyin, chọn đúng chữ Hán kèm nghĩa',
    promptField: 'pinyin',
    answerFormat: 'hanzi_meaning',
    group: 'pinyin',
  },
  {
    id: 'pinyin_to_meaning',
    label: 'Pinyin → Nghĩa Việt',
    shortLabel: 'Pinyin → Nghĩa',
    description: 'Hiện Pinyin, chọn đúng nghĩa tiếng Việt',
    promptField: 'pinyin',
    answerFormat: 'meaning',
    group: 'pinyin',
  },
  {
    id: 'meaning_to_hanzi',
    label: 'Nghĩa Việt → Hán tự',
    shortLabel: 'Nghĩa → Hán',
    description: 'Hiện nghĩa tiếng Việt, chọn đúng chữ Hán',
    promptField: 'meaning',
    answerFormat: 'hanzi',
    group: 'meaning',
  },
  {
    id: 'meaning_to_pinyin',
    label: 'Nghĩa Việt → Pinyin',
    shortLabel: 'Nghĩa → Pinyin',
    description: 'Hiện nghĩa tiếng Việt, chọn đúng Pinyin',
    promptField: 'meaning',
    answerFormat: 'pinyin',
    group: 'meaning',
  },
  {
    id: 'meaning_to_hanzi_pinyin',
    label: 'Nghĩa Việt → Hán tự + Pinyin',
    shortLabel: 'Nghĩa → Hán + Pinyin',
    description: 'Hiện nghĩa tiếng Việt, chọn đúng chữ Hán kèm Pinyin',
    promptField: 'meaning',
    answerFormat: 'hanzi_pinyin',
    group: 'meaning',
  },
];

export interface QuizConfig {
  deckIds: string[];
  mode: QuizDirectionMode;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  smartDistractors: boolean;
  /** Khi bật: ở các kiểu đáp án có kèm sẵn nghĩa (Pinyin + Nghĩa, Hán + Nghĩa), ẩn nghĩa trước khi chọn và chỉ hiện sau khi trả lời. */
  hideAnswerMeaningUntilAnswered?: boolean;
  questionCount: number | 'all';
  onlyWrongVocabs?: VocabItem[];
}

export interface QuizOption {
  id: string;
  vocabId: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  vocab: VocabItem;
  promptField: CardField;
  answerFormat: AnswerFormat;
  options: QuizOption[];
}

export interface QuizAnswerRecord {
  questionId: string;
  vocabId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  answeredAt: number;
}

export interface QuizSessionResult {
  total: number;
  correct: number;
  wrong: number;
  accuracy: number;
  durationMs: number;
  records: QuizAnswerRecord[];
  wrongVocabs: VocabItem[];
}
