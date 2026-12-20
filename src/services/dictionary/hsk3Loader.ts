import { normalizeSearchText } from '../../core/utils/chinese';
import { COMMON_HANZI_DICT } from '../seed/commonHanziDict';
import rawHsk3Json from './hsk3-1-4.json';

export interface IndexedHskEntry {
  hanzi: string;
  pinyin: string;
  meaning: string;
  partOfSpeech?: string;
  hskLevel?: number;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  // Các khóa tìm kiếm đã chuẩn hóa sẵn để lọc 3.189+ từ trong < 1ms
  normPinyin: string;
  compactPinyin: string;
  normMeaning: string;
  normSino: string;
}

interface RawHskPayload {
  version: string;
  totalOfficial: number;
  levels?: Record<string, number>;
  curatedPos?: Record<string, string>;
  rows: Array<[string, string, string, number, string?]>;
}

function buildIndexedEntry(input: {
  hanzi: string;
  pinyin: string;
  meaning: string;
  partOfSpeech?: string;
  hskLevel?: number;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
}): IndexedHskEntry {
  const normPinyin = normalizeSearchText(input.pinyin);
  return {
    ...input,
    normPinyin,
    compactPinyin: normPinyin.replace(/\s+/g, ''),
    normMeaning: normalizeSearchText(input.meaning),
    normSino: normalizeSearchText(input.sinoVietnamese ?? ''),
  };
}

/**
 * Nạp đồng bộ 100% toàn bộ bộ từ điển chuẩn HSK 3.0 Cấp 1–4 (3.189 từ) ngay trong bundle ứng dụng.
 * Không dùng .gz, không dùng fetch hay DecompressionStream -> bảo đảm PC (.exe) và Android (.apk)
 * luôn có cùng đúng 3.189 từ ngay lập tức mà không bao giờ bị lỗi lệch dữ liệu.
 */
function buildUnifiedHskEntries(): IndexedHskEntry[] {
  const payload = rawHsk3Json as unknown as RawHskPayload;
  const levels = payload.levels ?? {};
  const curatedPos = payload.curatedPos ?? {};
  const merged: IndexedHskEntry[] = [];
  const seen = new Set<string>();

  // 1. Giữ ~254 từ cốt lõi đã biên soạn tay (có đủ câu ví dụ + nghĩa), bổ sung nhãn HSK & Loại từ
  for (const curated of COMMON_HANZI_DICT) {
    seen.add(curated.hanzi);
    merged.push(
      buildIndexedEntry({
        hanzi: curated.hanzi,
        pinyin: curated.pinyin,
        meaning: curated.meaning,
        partOfSpeech: curatedPos[curated.hanzi],
        hskLevel: levels[curated.hanzi],
        sinoVietnamese: curated.sinoVietnamese,
        example: curated.example,
        exampleMeaning: curated.exampleMeaning,
      }),
    );
  }

  // 2. Ghép toàn bộ ~2.935 từ HSK 3.0 Cấp 1–4 còn lại kèm Loại từ chuẩn
  for (const row of payload.rows) {
    const [hanzi, pinyin, meaning, hskLevel, partOfSpeech] = row;
    if (!hanzi || seen.has(hanzi)) continue;
    seen.add(hanzi);
    merged.push(
      buildIndexedEntry({
        hanzi,
        pinyin,
        meaning,
        partOfSpeech: partOfSpeech || undefined,
        hskLevel,
      }),
    );
  }

  return merged;
}

const unifiedEntries: IndexedHskEntry[] = buildUnifiedHskEntries();
const exactLookupMap = new Map<string, IndexedHskEntry>(
  unifiedEntries.map((e) => [e.hanzi, e]),
);

export function ensureHsk3DictionaryLoaded(): Promise<IndexedHskEntry[]> {
  return Promise.resolve(unifiedEntries);
}

export function getLoadedHsk3Entries(): IndexedHskEntry[] {
  return unifiedEntries;
}

export function lookupHsk3Exact(hanzi: string): IndexedHskEntry | undefined {
  return exactLookupMap.get(hanzi.trim());
}

export function subscribeHsk3Dictionary(_cb: () => void): () => void {
  // Từ điển đã sẵn sàng đồng bộ 100% từ lúc khởi chạy
  return () => {};
}
