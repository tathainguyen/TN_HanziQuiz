import { pinyin } from 'pinyin-pro';

const HANZI_REGEX = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g;

/**
 * Tách tất cả ký tự Hán đơn trong một từ/cụm từ (giống Hanzii).
 * Ví dụ: "学习中文！" -> ["学", "习", "中", "文"]
 */
export function extractHanziChars(text: string): string[] {
  const matches = text.match(HANZI_REGEX);
  return matches ? Array.from(matches) : [];
}

/**
 * Chuẩn hóa chuỗi để tìm kiếm không phân biệt dấu (hỗ trợ cả tiếng Việt lẫn Pinyin).
 * Ví dụ: "học tập" -> "hoc tap", "nǐ hǎo" -> "ni hao", "đồng ý" -> "dong y"
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Kiểm tra từ vựng có khớp từ khóa tìm kiếm (Hán tự, Pinyin có/không dấu/không cách, Nghĩa Việt có/không dấu, Hán Việt).
 */
export function matchesVocabQuery(
  vocab: {
    hanzi: string;
    pinyin: string;
    meaning: string;
    partOfSpeech?: string;
    sinoVietnamese?: string;
  },
  rawQuery: string,
): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();
  if (vocab.hanzi.includes(trimmed)) return true;

  const normQuery = normalizeSearchText(trimmed);
  const compactQuery = normQuery.replace(/\s+/g, '');

  const fields = [vocab.pinyin, vocab.meaning, vocab.partOfSpeech ?? '', vocab.sinoVietnamese ?? ''];
  for (const field of fields) {
    if (!field) continue;
    if (field.toLowerCase().includes(lower)) return true;
    const normField = normalizeSearchText(field);
    if (normField.includes(normQuery)) return true;
    if (compactQuery.length >= 2 && normField.replace(/\s+/g, '').includes(compactQuery)) {
      return true;
    }
  }

  return false;
}

/**
 * Tự động sinh Pinyin có dấu từ chữ Hán nhờ thư viện pinyin-pro.
 */
export function autoGeneratePinyin(hanzi: string): string {
  const cleaned = hanzi.trim();
  if (!cleaned) return '';
  try {
    return pinyin(cleaned, { toneType: 'symbol', type: 'string' }).trim();
  } catch {
    return '';
  }
}

const TONE_MARKS: Record<string, [string, string, string, string, string]> = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'],
  e: ['e', 'ē', 'é', 'ě', 'è'],
  i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
  u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
  ü: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

/**
 * Chuyển đổi Pinyin dạng số sang dấu thanh điệu chuẩn:
 * Ví dụ: "ni3 hao3" -> "nǐ hǎo", "lv4 cha2" -> "lǜ chá"
 */
export function convertNumberedPinyin(input: string): string {
  return input.replace(/([a-zA-ZüÜ:]+)([1-5])/g, (_match, rawSyllable: string, toneStr: string) => {
    const tone = Number(toneStr);
    let syllable = rawSyllable.replace(/u:/gi, 'ü').replace(/v/g, 'ü').replace(/V/g, 'Ü');
    if (tone === 5) return syllable;

    const lower = syllable.toLowerCase();
    let targetIndex = -1;

    if (lower.includes('a')) {
      targetIndex = lower.indexOf('a');
    } else if (lower.includes('e')) {
      targetIndex = lower.indexOf('e');
    } else if (lower.includes('ou')) {
      targetIndex = lower.indexOf('o');
    } else {
      for (let i = lower.length - 1; i >= 0; i--) {
        if ('iouü'.includes(lower[i])) {
          targetIndex = i;
          break;
        }
      }
    }

    if (targetIndex === -1) return rawSyllable;

    const vowel = lower[targetIndex];
    const isUpper = syllable[targetIndex] !== vowel;
    const marked = TONE_MARKS[vowel]?.[tone] ?? vowel;
    const finalChar = isUpper ? marked.toUpperCase() : marked;

    return syllable.slice(0, targetIndex) + finalChar + syllable.slice(targetIndex + 1);
  });
}

export interface ParsedBulkRow {
  hanzi: string;
  pinyin: string;
  meaning: string;
  sinoVietnamese?: string;
}

/**
 * Phân tích dữ liệu dán hàng loạt (Excel / Google Sheets / Notepad).
 */
export function parseBulkVocabText(rawText: string): ParsedBulkRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  const results: ParsedBulkRow[] = [];

  for (const line of lines) {
    let parts: string[];
    if (line.includes('\t')) {
      parts = line.split('\t');
    } else if (line.includes('|')) {
      parts = line.split('|');
    } else if (line.includes(';')) {
      parts = line.split(';');
    } else if (line.includes(' - ')) {
      parts = line.split(' - ');
    } else {
      parts = line.split(',');
    }

    const cleaned = parts.map((p) => p.trim()).filter(Boolean);
    if (cleaned.length < 2) continue;

    const firstLower = cleaned[0].toLowerCase();
    if (['hanzi', 'chữ hán', 'từ hán', 'chinese', 'word'].includes(firstLower)) {
      continue;
    }

    const hanzi = cleaned[0];
    let pinyinText = '';
    let meaning = '';
    let sinoVietnamese: string | undefined;

    if (cleaned.length === 2) {
      pinyinText = autoGeneratePinyin(hanzi);
      meaning = cleaned[1];
    } else {
      pinyinText = convertNumberedPinyin(cleaned[1]) || autoGeneratePinyin(hanzi);
      meaning = cleaned[2];
      sinoVietnamese = cleaned[3];
    }

    if (hanzi && meaning) {
      results.push({
        hanzi,
        pinyin: pinyinText || autoGeneratePinyin(hanzi),
        meaning,
        sinoVietnamese,
      });
    }
  }

  return results;
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
