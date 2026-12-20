import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { VocabItem } from '../../core/models/vocab';
import {
  autoGeneratePinyin,
  extractHanziChars,
  matchesVocabQuery,
  normalizeSearchText,
} from '../../core/utils/chinese';
import {
  ensureHsk3DictionaryLoaded,
  getLoadedHsk3Entries,
  lookupHsk3Exact,
  type IndexedHskEntry,
} from './hsk3Loader';

export interface DictionaryMatch {
  hanzi: string;
  pinyin: string;
  meaning: string;
  hskLevel?: number;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  source: 'library' | 'dict';
}

export interface AutoFillResult {
  pinyin: string;
  meaning?: string;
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

const exampleCache = new Map<string, OnlineExampleResult | null>();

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
 * Tìm gợi ý thông minh trên cả Kho từ vựng người dùng và toàn bộ bộ HSK 3.0 Cấp 1–4 (~3.200 từ).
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

  // 2. Tìm trên toàn bộ bộ HSK 3.0 Cấp 1–4 (~3.200 từ đã lập chỉ mục sẵn)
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
      hskLevel: hskEntry.hskLevel,
      sinoVietnamese: hskEntry.sinoVietnamese,
      example: hskEntry.example,
      exampleMeaning: hskEntry.exampleMeaning,
      source: 'dict',
    };
  }

  return null;
}

function parseGoogleTranslateResponse(data: unknown): string | null {
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
  const translated = data[0]
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();
  return translated || null;
}

export async function translateZhToViOnline(text: string): Promise<string | null> {
  const cleaned = text.trim().slice(0, 160);
  if (!cleaned) return null;

  // 1. Electron PC: gọi qua IPC tránh CORS
  if (typeof window !== 'undefined' && window.electronApp?.translateZhToVi) {
    try {
      return await window.electronApp.translateZhToVi(cleaned);
    } catch {
      return null;
    }
  }

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=vi&dt=t&q=${encodeURIComponent(cleaned)}`;

  // 2. Android APK: gọi qua CapacitorHttp gốc không bị CORS
  try {
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({
        url,
        responseType: 'json',
        connectTimeout: 5000,
        readTimeout: 5000,
      });
      if (res.status >= 200 && res.status < 300) {
        return parseGoogleTranslateResponse(res.data);
      }
      return null;
    }
  } catch {
    return null;
  }

  // 3. Web Browser
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return parseGoogleTranslateResponse(data);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

interface TatoebaRawItem {
  text?: string;
  translations?: Array<Array<{ lang?: string; text?: string }>>;
}

function pickBestTatoebaSentence(
  results: TatoebaRawItem[],
  hanzi: string,
): { text: string; viText?: string } | null {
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
      if (viTrans) score += 30;
      return { text, viText: viTrans?.text?.trim(), score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0] ? { text: scored[0].text, viText: scored[0].viText } : null;
}

/**
 * Tìm 1 câu ví dụ tiếng Trung ngắn gọn kèm bản dịch tiếng Việt khi có Internet (Tatoeba API).
 * Mất mạng hoặc không có kết quả -> trả về null nhẹ nhàng, không bao giờ gây lỗi.
 */
export async function fetchOnlineExampleSentence(
  rawHanzi: string,
): Promise<OnlineExampleResult | null> {
  const hanzi = rawHanzi.trim().slice(0, 40);
  if (!hanzi || extractHanziChars(hanzi).length === 0) return null;

  if (exampleCache.has(hanzi)) {
    return exampleCache.get(hanzi) ?? null;
  }

  // 1. Electron PC: chạy trọn vẹn trong main process (không bị CORS)
  if (typeof window !== 'undefined' && window.electronApp?.fetchTatoebaExample) {
    try {
      const res = await window.electronApp.fetchTatoebaExample(hanzi);
      exampleCache.set(hanzi, res ?? null);
      return res ?? null;
    } catch {
      return null;
    }
  }

  const url = `https://tatoeba.org/en/api_v0/search?from=cmn&query=${encodeURIComponent(hanzi)}&sort=relevance`;

  // 2. Android APK: dùng CapacitorHttp gốc
  try {
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({
        url,
        responseType: 'json',
        connectTimeout: 6000,
        readTimeout: 6000,
      });
      if (res.status >= 200 && res.status < 300) {
        const results = Array.isArray(res.data?.results)
          ? (res.data.results as TatoebaRawItem[])
          : [];
        const best = pickBestTatoebaSentence(results, hanzi);
        if (best) {
          const exampleMeaning = best.viText || (await translateZhToViOnline(best.text)) || undefined;
          const out: OnlineExampleResult = { example: best.text, exampleMeaning };
          exampleCache.set(hanzi, out);
          return out;
        }
      }
      exampleCache.set(hanzi, null);
      return null;
    }
  } catch {
    return null;
  }

  // 3. Trên trình duyệt Web thuần: Tatoeba không bật CORS header nên bỏ qua êm ái (chạy đầy đủ trên PC .exe & Android .apk)
  exampleCache.set(hanzi, null);
  return null;
}

/**
 * Tự điền đầy đủ cho 1 từ chữ Hán:
 *  - Tầng 1 (Offline, 0ms): Tra Kho từ + toàn bộ HSK 3.0 Cấp 1–4 (~3.200 từ).
 *  - Tầng 2 (Khi có mạng): Nếu thiếu nghĩa -> dịch nhanh Trung→Việt; nếu thiếu câu ví dụ -> lấy câu ví dụ Tatoeba + dịch tiếng Việt.
 */
export async function autoFillVocabFields(
  rawHanzi: string,
  userVocabs: VocabItem[] = [],
  options: { fetchExampleOnline?: boolean } = { fetchExampleOnline: true },
): Promise<AutoFillResult> {
  await ensureHsk3DictionaryLoaded();
  const cleaned = rawHanzi.trim();
  const exact = lookupExactOffline(cleaned, userVocabs);

  const generatedPinyin = exact?.pinyin || autoGeneratePinyin(cleaned);
  let meaning = exact?.meaning;
  let example = exact?.example;
  let exampleMeaning = exact?.exampleMeaning;
  let fetchedOnlineExample = false;

  const hasHanzi = extractHanziChars(cleaned).length > 0;

  if (hasHanzi) {
    const tasks: Promise<void>[] = [];

    if (!meaning) {
      tasks.push(
        translateZhToViOnline(cleaned).then((translated) => {
          if (translated && translated.toLowerCase() !== cleaned.toLowerCase()) {
            meaning = translated;
          }
        }),
      );
    }

    if (options.fetchExampleOnline !== false && !example) {
      tasks.push(
        fetchOnlineExampleSentence(cleaned).then((ex) => {
          if (ex?.example) {
            example = ex.example;
            exampleMeaning = ex.exampleMeaning;
            fetchedOnlineExample = true;
          }
        }),
      );
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
  }

  return {
    pinyin: generatedPinyin,
    meaning,
    hskLevel: exact?.hskLevel,
    sinoVietnamese: exact?.sinoVietnamese,
    example,
    exampleMeaning,
    source: exact ? exact.source : meaning ? 'online' : 'pinyin_only',
    fetchedOnlineExample,
  };
}
