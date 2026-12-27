import {
  FLASHCARD_DIRECTION_MODES,
  type FlashcardConfig,
  type FlashcardDirectionMode,
  type FlashcardFaceFormat,
  type FlashcardItem,
} from '../../../core/models/flashcard';
import type { VocabItem } from '../../../core/models/vocab';
import { createId } from '../../../core/utils/chinese';
import { shuffleAvoidingPreviousOrder } from '../../../core/utils/shuffle';

const MIXED_FLASHCARD_POOL: Array<{
  frontFormat: FlashcardFaceFormat;
  backFormat: FlashcardFaceFormat;
}> = [
  { frontFormat: 'hanzi', backFormat: 'pinyin_meaning' },
  { frontFormat: 'pinyin_meaning', backFormat: 'hanzi' },
  { frontFormat: 'hanzi', backFormat: 'pinyin' },
  { frontFormat: 'hanzi', backFormat: 'meaning' },
  { frontFormat: 'pinyin', backFormat: 'hanzi' },
  { frontFormat: 'pinyin', backFormat: 'hanzi_meaning' },
  { frontFormat: 'meaning', backFormat: 'hanzi' },
  { frontFormat: 'meaning', backFormat: 'hanzi_pinyin' },
];

function resolveCardFaces(mode: FlashcardDirectionMode): {
  frontFormat: FlashcardFaceFormat;
  backFormat: FlashcardFaceFormat;
} {
  if (mode === 'mixed') {
    return MIXED_FLASHCARD_POOL[Math.floor(Math.random() * MIXED_FLASHCARD_POOL.length)];
  }

  const meta = FLASHCARD_DIRECTION_MODES.find((m) => m.id === mode);
  if (!meta || meta.frontFormat === 'mixed' || meta.backFormat === 'mixed') {
    return { frontFormat: 'hanzi', backFormat: 'pinyin_meaning' };
  }

  return {
    frontFormat: meta.frontFormat,
    backFormat: meta.backFormat,
  };
}

export function isVocabDueForSrs(vocab: VocabItem, now = Date.now()): boolean {
  const p = vocab.progress;
  if (!p) return true;
  if (p.streak < 2) return true;
  if (p.nextReviewAt !== undefined && p.nextReviewAt <= now) return true;
  return false;
}

export function generateFlashcards(
  allPoolVocabs: VocabItem[],
  config: FlashcardConfig,
  previousOrderIds: readonly string[] = [],
): FlashcardItem[] {
  const sourceVocabs =
    config.onlyForgottenVocabs && config.onlyForgottenVocabs.length > 0
      ? config.onlyForgottenVocabs
      : allPoolVocabs;

  if (sourceVocabs.length === 0) return [];

  let orderedVocabs: VocabItem[];
  if (config.shuffleCards) {
    orderedVocabs = shuffleAvoidingPreviousOrder(sourceVocabs, previousOrderIds, (v) => v.id);
  } else {
    orderedVocabs = [...sourceVocabs];
  }

  if (config.cardCount !== 'all' && config.cardCount > 0) {
    orderedVocabs = orderedVocabs.slice(0, Math.min(config.cardCount, orderedVocabs.length));
  }

  return orderedVocabs.map((vocab) => {
    const { frontFormat, backFormat } = resolveCardFaces(config.mode);
    return {
      id: createId(),
      vocab,
      frontFormat,
      backFormat,
      frontAllowAudio: frontFormat !== 'meaning',
    };
  });
}
