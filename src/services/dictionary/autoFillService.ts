import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { VocabItem } from '../../core/models/vocab';
import {
  autoGeneratePinyin,
  extractHanziChars,
  matchesVocabQuery,
} from '../../core/utils/chinese';
import { COMMON_HANZI_DICT } from '../seed/commonHanziDict';

export interface DictionaryMatch {
  hanzi: string;
  pinyin: string;
  meaning: string;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  source: 'library' | 'dict';
}

export interface AutoFillResult {
  pinyin: string;
  meaning?: string;
  sinoVietnamese?: string;
  example?: string;
  exampleMeaning?: string;
  source: 'library' | 'dict' | 'online' | 'pinyin_only';
}

/**
 * Tìm gợi ý từ vựng bằng Chữ Hán, Pinyin (có/không dấu/viết liền) hoặc Nghĩa tiếng Việt
 * trên cả Kho từ vựng người dùng và Từ điển HSK tích hợp sẵn.
 */
export function searchDictionarySuggestions(
  rawQuery: string,
  userVocabs: VocabItem[] = [],
  limit = 10,
): DictionaryMatch[] {
  const q = rawQuery.trim();
  if (!q) return [];

  const results: DictionaryMatch[] = [];
  const seen = new Set<string>();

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
        results.push({
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          meaning: v.meaning,
          sinoVietnamese: v.meta.sinoVietnamese,
          example: v.meta.example,
          exampleMeaning: v.meta.exampleMeaning,
          source: 'library',
        });
      }
    }
    if (results.length >= limit) return results;
  }

  for (const entry of COMMON_HANZI_DICT) {
    if (seen.has(entry.hanzi)) continue;
    if (matchesVocabQuery(entry, q)) {
      seen.add(entry.hanzi);
      results.push({
        hanzi: entry.hanzi,
        pinyin: entry.pinyin,
        meaning: entry.meaning,
        sinoVietnamese: entry.sinoVietnamese,
        example: entry.example,
        exampleMeaning: entry.exampleMeaning,
        source: 'dict',
      });
    }
    if (results.length >= limit) break;
  }

  return results;
}

export function lookupExactOffline(
  hanzi: string,
  userVocabs: VocabItem[] = [],
): DictionaryMatch | null {
  const cleaned = hanzi.trim();
  if (!cleaned) return null;

  const fromLib = userVocabs.find((v) => v.hanzi === cleaned);
  if (fromLib) {
    return {
      hanzi: fromLib.hanzi,
      pinyin: fromLib.pinyin,
      meaning: fromLib.meaning,
      sinoVietnamese: fromLib.meta.sinoVietnamese,
      example: fromLib.meta.example,
      exampleMeaning: fromLib.meta.exampleMeaning,
      source: 'library',
    };
  }

  const fromDict = COMMON_HANZI_DICT.find((d) => d.hanzi === cleaned);
  if (fromDict) {
    return {
      hanzi: fromDict.hanzi,
      pinyin: fromDict.pinyin,
      meaning: fromDict.meaning,
      sinoVietnamese: fromDict.sinoVietnamese,
      example: fromDict.example,
      exampleMeaning: fromDict.exampleMeaning,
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

async function translateZhToViOnline(text: string): Promise<string | null> {
  const cleaned = text.trim().slice(0, 120);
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

/**
 * Tự điền đầy đủ cho 1 từ chữ Hán:
 *  - Tầng 1 (0ms, offline): Tra Kho từ + Từ điển HSK tích hợp sẵn -> điền đủ Pinyin, Nghĩa, Hán Việt, Ví dụ & Dịch ví dụ.
 *  - Tầng 2 (Online dự phòng cho từ hiếm): Sinh Pinyin bằng pinyin-pro + dịch Nghĩa tiếng Việt qua Google Translate.
 */
export async function autoFillVocabFields(
  rawHanzi: string,
  userVocabs: VocabItem[] = [],
): Promise<AutoFillResult> {
  const cleaned = rawHanzi.trim();
  const exact = lookupExactOffline(cleaned, userVocabs);
  if (exact) {
    return {
      pinyin: exact.pinyin || autoGeneratePinyin(cleaned),
      meaning: exact.meaning,
      sinoVietnamese: exact.sinoVietnamese,
      example: exact.example,
      exampleMeaning: exact.exampleMeaning,
      source: exact.source,
    };
  }

  const generatedPinyin = autoGeneratePinyin(cleaned);

  if (extractHanziChars(cleaned).length > 0) {
    const translated = await translateZhToViOnline(cleaned);
    if (translated && translated.toLowerCase() !== cleaned.toLowerCase()) {
      return {
        pinyin: generatedPinyin,
        meaning: translated,
        source: 'online',
      };
    }
  }

  return {
    pinyin: generatedPinyin,
    source: 'pinyin_only',
  };
}
