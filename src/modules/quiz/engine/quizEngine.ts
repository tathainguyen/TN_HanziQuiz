import {
  QUIZ_DIRECTION_MODES,
  type AnswerFormat,
  type CardField,
  type QuizConfig,
  type QuizDirectionMode,
  type QuizOption,
  type QuizQuestion,
} from '../../../core/models/quiz';
import type { VocabItem } from '../../../core/models/vocab';
import { createId, extractHanziChars } from '../../../core/utils/chinese';
import { fisherYatesShuffle, shuffleAvoidingPreviousOrder } from '../../../core/utils/shuffle';

const MIXED_POOL: Array<{ promptField: CardField; answerFormat: AnswerFormat }> = [
  { promptField: 'hanzi', answerFormat: 'pinyin_meaning' },
  { promptField: 'hanzi', answerFormat: 'pinyin' },
  { promptField: 'hanzi', answerFormat: 'meaning' },
  { promptField: 'pinyin', answerFormat: 'hanzi' },
  { promptField: 'pinyin', answerFormat: 'hanzi_meaning' },
  { promptField: 'meaning', answerFormat: 'hanzi' },
  { promptField: 'meaning', answerFormat: 'hanzi_pinyin' },
];

function resolveQuestionStyle(mode: QuizDirectionMode): {
  promptField: CardField;
  answerFormat: AnswerFormat;
} {
  if (mode === 'mixed') {
    const picked = MIXED_POOL[Math.floor(Math.random() * MIXED_POOL.length)];
    return picked;
  }

  const meta = QUIZ_DIRECTION_MODES.find((m) => m.id === mode);
  if (!meta || meta.promptField === 'mixed' || meta.answerFormat === 'mixed') {
    return { promptField: 'hanzi', answerFormat: 'pinyin_meaning' };
  }

  return {
    promptField: meta.promptField,
    answerFormat: meta.answerFormat,
  };
}

function getOptionSignature(
  item: VocabItem,
  format: AnswerFormat,
  hideAnswerMeaningUntilAnswered = false,
): string {
  switch (format) {
    case 'hanzi':
      return item.hanzi.trim().toLowerCase();
    case 'pinyin':
      return item.pinyin.trim().toLowerCase();
    case 'meaning':
      return item.meaning.trim().toLowerCase();
    case 'pinyin_meaning':
      return hideAnswerMeaningUntilAnswered
        ? item.pinyin.trim().toLowerCase()
        : `${item.pinyin.trim().toLowerCase()}|${item.meaning.trim().toLowerCase()}`;
    case 'hanzi_pinyin':
      return `${item.hanzi.trim().toLowerCase()}|${item.pinyin.trim().toLowerCase()}`;
    case 'hanzi_meaning':
      return hideAnswerMeaningUntilAnswered
        ? item.hanzi.trim().toLowerCase()
        : `${item.hanzi.trim().toLowerCase()}|${item.meaning.trim().toLowerCase()}`;
  }
}

/**
 * Chọn 3 đáp án nhiễu (distractors).
 * Khi bật smartDistractors: ưu tiên các từ có cùng số lượng chữ Hán với đáp án đúng
 * để người học không thể đoán mò dựa vào độ dài từ.
 */
function pickDistractors(
  target: VocabItem,
  pool: VocabItem[],
  answerFormat: AnswerFormat,
  smartDistractors: boolean,
  hideAnswerMeaningUntilAnswered = false,
  count = 3,
): VocabItem[] {
  const targetSig = getOptionSignature(target, answerFormat, hideAnswerMeaningUntilAnswered);
  const candidates = pool.filter(
    (item) =>
      item.id !== target.id &&
      getOptionSignature(item, answerFormat, hideAnswerMeaningUntilAnswered) !== targetSig,
  );

  // Loại trùng signature giữa các đáp án nhiễu
  const deduped: VocabItem[] = [];
  const seenSigs = new Set<string>([targetSig]);
  for (const item of fisherYatesShuffle(candidates)) {
    const sig = getOptionSignature(item, answerFormat, hideAnswerMeaningUntilAnswered);
    if (!seenSigs.has(sig)) {
      seenSigs.add(sig);
      deduped.push(item);
    }
  }

  if (!smartDistractors) {
    return deduped.slice(0, count);
  }

  const targetCharCount = extractHanziChars(target.hanzi).length || target.hanzi.length;
  const sameLength = deduped.filter(
    (item) => (extractHanziChars(item.hanzi).length || item.hanzi.length) === targetCharCount,
  );
  const otherLength = deduped.filter(
    (item) => (extractHanziChars(item.hanzi).length || item.hanzi.length) !== targetCharCount,
  );

  return [...sameLength, ...otherLength].slice(0, count);
}

export function generateQuizQuestions(
  allPoolVocabs: VocabItem[],
  config: QuizConfig,
  previousOrderIds: readonly string[] = [],
): QuizQuestion[] {
  const sourceVocabs =
    config.onlyWrongVocabs && config.onlyWrongVocabs.length > 0
      ? config.onlyWrongVocabs
      : allPoolVocabs;

  if (sourceVocabs.length === 0) return [];

  let orderedVocabs: VocabItem[];
  if (config.shuffleQuestions) {
    orderedVocabs = shuffleAvoidingPreviousOrder(sourceVocabs, previousOrderIds, (v) => v.id);
  } else {
    orderedVocabs = [...sourceVocabs];
  }

  if (config.questionCount !== 'all' && config.questionCount > 0) {
    orderedVocabs = orderedVocabs.slice(0, Math.min(config.questionCount, orderedVocabs.length));
  }

  return orderedVocabs.map((vocab) => {
    const { promptField, answerFormat } = resolveQuestionStyle(config.mode);
    const distractors = pickDistractors(
      vocab,
      allPoolVocabs,
      answerFormat,
      config.smartDistractors,
      Boolean(config.hideAnswerMeaningUntilAnswered),
      3,
    );

    const rawOptions: QuizOption[] = [
      {
        id: createId(),
        vocabId: vocab.id,
        hanzi: vocab.hanzi,
        pinyin: vocab.pinyin,
        meaning: vocab.meaning,
        isCorrect: true,
      },
      ...distractors.map((d) => ({
        id: createId(),
        vocabId: d.id,
        hanzi: d.hanzi,
        pinyin: d.pinyin,
        meaning: d.meaning,
        isCorrect: false,
      })),
    ];

    const finalOptions = config.shuffleOptions ? fisherYatesShuffle(rawOptions) : rawOptions;

    return {
      id: createId(),
      vocab,
      promptField,
      answerFormat,
      options: finalOptions,
    };
  });
}
