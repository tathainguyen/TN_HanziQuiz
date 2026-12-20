import { normalizeSearchText } from '../../core/utils/chinese';
import { COMMON_HANZI_DICT } from '../seed/commonHanziDict';

export interface IndexedHskEntry {
  hanzi: string;
  pinyin: string;
  meaning: string;
  hskLevel?: number;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  // Các khóa tìm kiếm đã chuẩn hóa sẵn để lọc 3.200+ từ trong < 1ms
  normPinyin: string;
  compactPinyin: string;
  normMeaning: string;
  normSino: string;
}

interface RawHskPayload {
  version: string;
  totalOfficial: number;
  levels?: Record<string, number>;
  rows: Array<[string, string, string, number]>;
}

function buildIndexedEntry(input: {
  hanzi: string;
  pinyin: string;
  meaning: string;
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

// Khởi tạo ngay với ~254 từ cốt lõi đã biên soạn sẵn (có đủ câu ví dụ) để không bao giờ bị trống
let unifiedEntries: IndexedHskEntry[] = COMMON_HANZI_DICT.map((entry) =>
  buildIndexedEntry({
    hanzi: entry.hanzi,
    pinyin: entry.pinyin,
    meaning: entry.meaning,
    sinoVietnamese: entry.sinoVietnamese,
    example: entry.example,
    exampleMeaning: entry.exampleMeaning,
  }),
);

let exactLookupMap = new Map<string, IndexedHskEntry>(
  unifiedEntries.map((e) => [e.hanzi, e]),
);

let loadedFullHsk = false;
let loadPromise: Promise<IndexedHskEntry[]> | null = null;
const listeners = new Set<() => void>();

async function decodeMaybeGzippedJson(res: Response): Promise<RawHskPayload | null> {
  try {
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.length < 2) return null;

    // Nếu còn nén gzip (magic bytes 0x1f 0x8b) -> giải nén; nếu trình duyệt đã tự giải nén -> đọc thẳng JSON
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (typeof DecompressionStream === 'undefined') return null;
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const text = await new Response(stream).text();
      return JSON.parse(text) as RawHskPayload;
    }

    const text = new TextDecoder('utf-8').decode(bytes);
    return JSON.parse(text) as RawHskPayload;
  } catch {
    return null;
  }
}

async function fetchRawHskPayload(): Promise<RawHskPayload | null> {
  // 1. Electron PC (file://): đọc trực tiếp qua IPC tránh lỗi fetch file://
  if (typeof window !== 'undefined' && window.electronApp?.readHskDictionary) {
    try {
      const data = await window.electronApp.readHskDictionary();
      if (data && typeof data === 'object' && Array.isArray((data as RawHskPayload).rows)) {
        return data as RawHskPayload;
      }
    } catch {
      // fallback xuống fetch
    }
  }

  // 2. Web / PWA / Capacitor Android
  const urls = ['./data/hsk3-1-4.json.gz', '/data/hsk3-1-4.json.gz'];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const parsed = await decodeMaybeGzippedJson(res);
      if (parsed && Array.isArray(parsed.rows)) return parsed;
    } catch {
      // thử url kế tiếp
    }
  }
  return null;
}

/**
 * Nạp 1 lần toàn bộ bộ từ điển chuẩn HSK 3.0 Cấp 1–4 (~3.200 từ) từ file nén offline.
 */
export function ensureHsk3DictionaryLoaded(): Promise<IndexedHskEntry[]> {
  if (loadedFullHsk) return Promise.resolve(unifiedEntries);
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const payload = await fetchRawHskPayload();
    if (!payload) {
      loadPromise = null;
      return unifiedEntries;
    }

    const levels = payload.levels ?? {};
    const merged: IndexedHskEntry[] = [];
    const seen = new Set<string>();

    // Giữ nguyên ~254 từ cốt lõi đã biên soạn tay (gắn thêm nhãn hskLevel chính xác)
    for (const curated of COMMON_HANZI_DICT) {
      seen.add(curated.hanzi);
      merged.push(
        buildIndexedEntry({
          hanzi: curated.hanzi,
          pinyin: curated.pinyin,
          meaning: curated.meaning,
          hskLevel: levels[curated.hanzi],
          sinoVietnamese: curated.sinoVietnamese,
          example: curated.example,
          exampleMeaning: curated.exampleMeaning,
        }),
      );
    }

    // Ghép toàn bộ ~2.935 từ HSK 3.0 Cấp 1-4 còn lại
    for (const row of payload.rows) {
      const [hanzi, pinyin, meaning, hskLevel] = row;
      if (!hanzi || seen.has(hanzi)) continue;
      seen.add(hanzi);
      merged.push(
        buildIndexedEntry({
          hanzi,
          pinyin,
          meaning,
          hskLevel,
        }),
      );
    }

    unifiedEntries = merged;
    exactLookupMap = new Map(merged.map((e) => [e.hanzi, e]));
    loadedFullHsk = true;
    listeners.forEach((cb) => cb());
    return unifiedEntries;
  })();

  return loadPromise;
}

export function getLoadedHsk3Entries(): IndexedHskEntry[] {
  return unifiedEntries;
}

export function lookupHsk3Exact(hanzi: string): IndexedHskEntry | undefined {
  return exactLookupMap.get(hanzi.trim());
}

export function subscribeHsk3Dictionary(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
