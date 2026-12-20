import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { VocabItem } from '../../core/models/vocab';
import {
  autoGeneratePinyin,
  extractHanziChars,
  matchesVocabQuery,
  normalizeSearchText,
} from '../../core/utils/chinese';
import {
  getLoadedHsk3Entries,
  lookupHsk3Exact,
  type IndexedHskEntry,
} from './hsk3Loader';

export interface DictionaryMatch {
  hanzi: string;
  pinyin: string;
  meaning: string;
  partOfSpeech?: string;
  hskLevel?: number;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  source: 'library' | 'dict';
}

export interface AutoFillResult {
  pinyin: string;
  meaning?: string;
  partOfSpeech?: string;
  hskLevel?: number;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  source: 'library' | 'dict' | 'online' | 'pinyin_only';
  fetchedOnlineExample?: boolean;
}

export interface OnlineExampleResult {
  example: string;
  exampleMeaning?: string;
}

const MOBILE_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

// Chỉ lưu cache các ví dụ đã có ĐẦY ĐỦ cả câu tiếng Trung lẫn nghĩa tiếng Việt (không bao giờ cache kết quả lỗi/thiếu nghĩa)
const exampleCache = new Map<string, OnlineExampleResult>();

function scoreHskMatch(entry: IndexedHskEntry, rawQuery: string, normQ: string, compactQ: string): number {
  if (entry.hanzi === rawQuery) return 1000;
  if (entry.hanzi.startsWith(rawQuery)) return 800;
  if (entry.hanzi.includes(rawQuery)) return 650;

  if (entry.normPinyin === normQ || entry.compactPinyin === compactQ) return 750;
  if (entry.normPinyin.startsWith(normQ) || entry.compactPinyin.startsWith(compactQ)) return 550;

  if (entry.normMeaning === normQ) return 700;
  if (entry.normMeaning.startsWith(normQ)) return 500;

  if (compactQ.length >= 2 && entry.compactPinyin.includes(compactQ)) return 400;
  if (entry.normMeaning.includes(normQ)) return 350;
  if (entry.normSino && entry.normSino.includes(normQ)) return 300;

  return 0;
}

/**
 * Tìm gợi ý thông minh trên cả Kho từ vựng người dùng và toàn bộ bộ HSK 3.0 Cấp 1–4 (3.189 từ).
 * Xếp hạng ưu tiên: khớp chính xác -> khớp đầu từ -> cấp HSK thấp (phổ biến) -> có sẵn ví dụ.
 */
export function searchDictionarySuggestions(
  rawQuery: string,
  userVocabs: VocabItem[] = [],
  limit = 12,
): DictionaryMatch[] {
  const q = rawQuery.trim();
  if (!q) return [];

  const results: DictionaryMatch[] = [];
  const seen = new Set<string>();

  // 1. Ưu tiên các từ có sẵn trong Kho từ vựng của người dùng
  for (const v of userVocabs) {
    if (
      matchesVocabQuery(
        {
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          meaning: v.meaning,
          sinoVietnamese: v.meta.sinoVietnamese,
        },
        q,
      )
    ) {
      if (!seen.has(v.hanzi)) {
        seen.add(v.hanzi);
        const hskMeta = lookupHsk3Exact(v.hanzi);
        results.push({
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          meaning: v.meaning,
          partOfSpeech: v.meta.partOfSpeech ?? hskMeta?.partOfSpeech,
          hskLevel: hskMeta?.hskLevel,
          sinoVietnamese: v.meta.sinoVietnamese ?? hskMeta?.sinoVietnamese,
          example: v.meta.example ?? hskMeta?.example,
          exampleMeaning: v.meta.exampleMeaning ?? hskMeta?.exampleMeaning,
          source: 'library',
        });
      }
    }
    if (results.length >= limit) return results;
  }

  // 2. Tìm trên toàn bộ bộ HSK 3.0 Cấp 1–4 (3.189 từ đã lập chỉ mục đồng bộ trên cả PC & Android)
  const normQ = normalizeSearchText(q);
  const compactQ = normQ.replace(/\s+/g, '');
  const hskEntries = getLoadedHsk3Entries();

  const scoredHsk: Array<{ entry: IndexedHskEntry; score: number }> = [];
  for (const entry of hskEntries) {
    if (seen.has(entry.hanzi)) continue;
    const baseScore = scoreHskMatch(entry, q, normQ, compactQ);
    if (baseScore <= 0) continue;

    // Thưởng nhẹ cho cấp HSK phổ biến hơn (1 > 2 > 3 > 4) và từ có sẵn câu ví dụ
    const levelBonus = entry.hskLevel ? (5 - entry.hskLevel) * 12 : 10;
    const exampleBonus = entry.example ? 8 : 0;
    scoredHsk.push({ entry, score: baseScore + levelBonus + exampleBonus });
  }

  scoredHsk.sort((a, b) => b.score - a.score);

  const remaining = limit - results.length;
  for (const { entry } of scoredHsk.slice(0, remaining)) {
    seen.add(entry.hanzi);
    results.push({
      hanzi: entry.hanzi,
      pinyin: entry.pinyin,
      meaning: entry.meaning,
      partOfSpeech: entry.partOfSpeech,
      hskLevel: entry.hskLevel,
      sinoVietnamese: entry.sinoVietnamese,
      example: entry.example,
      exampleMeaning: entry.exampleMeaning,
      source: 'dict',
    });
  }

  return results;
}

export function lookupExactOffline(
  hanzi: string,
  userVocabs: VocabItem[] = [],
): DictionaryMatch | null {
  const cleaned = hanzi.trim();
  if (!cleaned) return null;

  const hskEntry = lookupHsk3Exact(cleaned);

  const fromLib = userVocabs.find((v) => v.hanzi === cleaned);
  if (fromLib) {
    return {
      hanzi: fromLib.hanzi,
      pinyin: fromLib.pinyin,
      meaning: fromLib.meaning,
      partOfSpeech: fromLib.meta.partOfSpeech ?? hskEntry?.partOfSpeech,
      hskLevel: hskEntry?.hskLevel,
      sinoVietnamese: fromLib.meta.sinoVietnamese ?? hskEntry?.sinoVietnamese,
      example: fromLib.meta.example ?? hskEntry?.example,
      exampleMeaning: fromLib.meta.exampleMeaning ?? hskEntry?.exampleMeaning,
      source: 'library',
    };
  }

  if (hskEntry) {
    return {
      hanzi: hskEntry.hanzi,
      pinyin: hskEntry.pinyin,
      meaning: hskEntry.meaning,
      partOfSpeech: hskEntry.partOfSpeech,
      hskLevel: hskEntry.hskLevel,
      sinoVietnamese: hskEntry.sinoVietnamese,
      example: hskEntry.example,
      exampleMeaning: hskEntry.exampleMeaning,
      source: 'dict',
    };
  }

  return null;
}

function parseJsonSafe(raw: unknown): unknown {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return raw;
}

function parseGoogleTranslateResponse(raw: unknown): string | null {
  const data = parseJsonSafe(raw);
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
  const translated = data[0]
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();
  return translated || null;
}

/**
 * Tải JSON qua mạng trên Android bằng CapacitorHttp với responseType='text'
 * (tránh lỗi Capacitor Java JSArray khi parse mảng JSON lồng nhau của Google Translate)
 * kèm User-Agent chuẩn Chrome giống bản Windows PC.
 */
async function fetchJsonNativeOrBrowser(url: string, timeoutMs = 7000): Promise<unknown> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await CapacitorHttp.get({
        url,
        responseType: 'text',
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
        headers: {
          'User-Agent': MOBILE_USER_AGENT,
          Accept: 'application/json, text/plain, */*',
        },
      });
      if (res.status >= 200 && res.status < 300) {
        return parseJsonSafe(res.data);
      }
      return null;
    } catch {
      return null;
    }
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const text = await res.text();
    return parseJsonSafe(text);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function translateToViOnline(
  rawText: string,
  sourceLang: 'zh-CN' | 'en' = 'zh-CN',
): Promise<string | null> {
  const cleaned = rawText.trim().slice(0, 180);
  if (!cleaned) return null;

  // 1. Windows PC (Electron): gọi qua IPC main process (đã tích hợp sẵn retry + MyMemory fallback)
  if (sourceLang === 'zh-CN' && typeof window !== 'undefined' && window.electronApp?.translateZhToVi) {
    try {
      return await window.electronApp.translateZhToVi(cleaned);
    } catch {
      return null;
    }
  }

  const encoded = encodeURIComponent(cleaned);
  const googleUrls = [
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=vi&dt=t&q=${encoded}`,
    `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=${sourceLang}&tl=vi&dt=t&q=${encoded}`,
  ];

  for (const url of googleUrls) {
    const data = await fetchJsonNativeOrBrowser(url, 7000);
    const translated = parseGoogleTranslateResponse(data);
    if (translated && translated.toLowerCase() !== cleaned.toLowerCase()) {
      return translated;
    }
  }

  // Dự phòng MyMemory nếu Google Translate bị giới hạn tạm thời (đồng bộ 100% với PC Electron)
  const mmUrl = `https://api.mymemory.translated.net/get?q=${encoded}&langpair=${sourceLang}|vi`;
  const mmData = (await fetchJsonNativeOrBrowser(mmUrl, 7000)) as {
    responseData?: { translatedText?: string };
  } | null;
  const mmText =
    typeof mmData?.responseData?.translatedText === 'string'
      ? mmData.responseData.translatedText.trim()
      : '';
  if (
    mmText &&
    !mmText.toUpperCase().includes('MYMEMORY WARNING') &&
    mmText.toLowerCase() !== cleaned.toLowerCase()
  ) {
    return mmText;
  }

  return null;
}

export function translateZhToViOnline(text: string): Promise<string | null> {
  return translateToViOnline(text, 'zh-CN');
}

interface TatoebaRawItem {
  text?: string;
  translations?: Array<Array<{ lang?: string; text?: string }>>;
}

function pickBestTatoebaSentence(
  results: TatoebaRawItem[],
  hanzi: string,
): { text: string; viText?: string; enText?: string } | null {
  const withWord = results.filter(
    (item) => typeof item?.text === 'string' && item.text.includes(hanzi),
  );
  const pool = withWord.length > 0 ? withWord : results;

  const scored = pool
    .filter((item) => typeof item?.text === 'string' && item.text.trim().length >= 4)
    .map((item) => {
      const text = item.text!.trim();
      const len = text.length;
      let score = 0;
      if (len >= 5 && len <= 18) score += 50;
      else if (len > 18 && len <= 26) score += 25;
      else score -= Math.abs(len - 12);

      const flatTrans = Array.isArray(item.translations) ? item.translations.flat() : [];
      const viTrans = flatTrans.find(
        (t) => t && t.lang === 'vie' && typeof t.text === 'string' && t.text.trim(),
      );
      const enTrans = flatTrans.find(
        (t) => t && t.lang === 'eng' && typeof t.text === 'string' && t.text.trim(),
      );
      if (viTrans) score += 35;
      else if (enTrans) score += 10;
      return {
        text,
        viText: viTrans?.text?.trim(),
        enText: enTrans?.text?.trim(),
        score,
      };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]
    ? { text: scored[0].text, viText: scored[0].viText, enText: scored[0].enText }
    : null;
}

/**
 * Tìm 1 câu ví dụ tiếng Trung ngắn gọn kèm bản dịch tiếng Việt khi có Internet (Tatoeba API).
 * PC (.exe) và Android (.apk) chạy cùng 1 thuật toán ưu tiên:
 *  bản dịch Việt có sẵn -> dịch Trung→Việt (Google + retry + MyMemory) -> dự phòng dịch từ bản Anh.
 */
export async function fetchOnlineExampleSentence(
  rawHanzi: string,
): Promise<OnlineExampleResult | null> {
  const hanzi = rawHanzi.trim().slice(0, 40);
  if (!hanzi || extractHanziChars(hanzi).length === 0) return null;

  const cached = exampleCache.get(hanzi);
  if (cached) return cached;

  // 1. Windows PC (Electron): chạy trọn vẹn trong main process
  if (typeof window !== 'undefined' && window.electronApp?.fetchTatoebaExample) {
    try {
      const res = await window.electronApp.fetchTatoebaExample(hanzi);
      if (res?.example && res.exampleMeaning) {
        exampleCache.set(hanzi, res);
      }
      return res ?? null;
    } catch {
      return null;
    }
  }

  // 2. Android APK: dùng CapacitorHttp với responseType='text' + User-Agent chuẩn trình duyệt
  if (Capacitor.isNativePlatform()) {
    const url = `https://tatoeba.org/en/api_v0/search?from=cmn&query=${encodeURIComponent(hanzi)}&sort=relevance`;
    const parsed = (await fetchJsonNativeOrBrowser(url, 7500)) as {
      results?: TatoebaRawItem[];
    } | null;
    const results = Array.isArray(parsed?.results) ? parsed.results : [];
    const best = pickBestTatoebaSentence(results, hanzi);
    if (!best) return null;

    let exampleMeaning = best.viText || (await translateToViOnline(best.text, 'zh-CN'));
    if (!exampleMeaning && best.enText) {
      exampleMeaning = await translateToViOnline(best.enText, 'en');
    }

    const out: OnlineExampleResult = {
      example: best.text,
      exampleMeaning: exampleMeaning || undefined,
    };
    if (out.example && out.exampleMeaning) {
      exampleCache.set(hanzi, out);
    }
    return out;
  }

  return null;
}

/**
 * Tự điền đầy đủ cho 1 từ chữ Hán (đồng bộ 100% giữa PC .exe & Android .apk):
 *  - Tầng 1 (Offline, 0ms): Tra Kho từ + toàn bộ 3.189 từ chuẩn HSK 3.0 Cấp 1–4 (kèm Loại từ).
 *  - Tầng 2 (Khi có mạng): Nếu thiếu nghĩa -> dịch Trung→Việt; nếu thiếu ví dụ -> lấy ví dụ Tatoeba + nghĩa Việt;
 *    nếu người dùng đã có sẵn câu ví dụ nhưng chưa có nghĩa ví dụ -> tự dịch luôn nghĩa câu ví dụ đó!
 */
export async function autoFillVocabFields(
  rawHanzi: string,
  userVocabs: VocabItem[] = [],
  options: {
    fetchExampleOnline?: boolean;
    existingExample?: string;
    existingExampleMeaning?: string;
  } = { fetchExampleOnline: true },
): Promise<AutoFillResult> {
  const cleaned = rawHanzi.trim();
  const exact = lookupExactOffline(cleaned, userVocabs);

  const generatedPinyin = exact?.pinyin || autoGeneratePinyin(cleaned);
  let meaning = exact?.meaning;
  const partOfSpeech = exact?.partOfSpeech;
  let example = options.existingExample?.trim() || exact?.example;
  let exampleMeaning = options.existingExampleMeaning?.trim() || exact?.exampleMeaning;
  let fetchedOnlineExample = false;

  const hasHanzi = extractHanziChars(cleaned).length > 0;

  if (hasHanzi) {
    // 1. Dịch nghĩa từ nếu từ ngoài bảng HSK 1–4
    if (!meaning) {
      const translated = await translateZhToViOnline(cleaned);
      if (translated && translated.toLowerCase() !== cleaned.toLowerCase()) {
        meaning = translated;
      }
    }

    // 2. Lấy câu ví dụ + nghĩa ví dụ (chạy tuần tự sau dịch nghĩa từ để tránh bị Google Translate giới hạn tần suất)
    if (options.fetchExampleOnline !== false && !example) {
      const ex = await fetchOnlineExampleSentence(cleaned);
      if (ex?.example) {
        example = ex.example;
        exampleMeaning = ex.exampleMeaning;
        fetchedOnlineExample = true;
      }
    } else if (example && !exampleMeaning) {
      // Đã có câu ví dụ (từ trước hoặc nhập tay) nhưng còn trống nghĩa ví dụ -> tự dịch hộ luôn!
      const translatedEx = await translateZhToViOnline(example);
      if (translatedEx) {
        exampleMeaning = translatedEx;
      }
    }
  }

  return {
    pinyin: generatedPinyin,
    meaning,
    partOfSpeech,
    hskLevel: exact?.hskLevel,
    sinoVietnamese: exact?.sinoVietnamese,
    example,
    exampleMeaning,
    source: exact ? exact.source : meaning ? 'online' : 'pinyin_only',
    fetchedOnlineExample,
  };
}
