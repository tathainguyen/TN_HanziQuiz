import { autoGeneratePinyin, extractHanziChars } from '../../core/utils/chinese';
import { getLoadedHsk3Entries, lookupHsk3Exact } from '../dictionary/hsk3Loader';
import rawDecompositionJson from './hanziDecomposition.json';
import { COMPONENT_VI_MEANINGS, CORE_RADICALS_HSK13 } from './radicalsData';

type RawDecompositionEntry = [
  radical: string,
  decomposition: string,
  etymType?: string,
  semantic?: string,
  phonetic?: string,
];

export type HanziEtymologyType = 'pictographic' | 'ideographic' | 'pictophonetic' | 'compound';

export interface HanziComponentPart {
  symbol: string;
  meaning?: string;
  pinyin?: string;
  role: 'semantic' | 'phonetic' | 'radical' | 'part';
}

export interface RelatedHskChar {
  hanzi: string;
  pinyin: string;
  meaning: string;
  hskLevel?: number;
}

export interface HanziDecompositionInfo {
  char: string;
  radical: string;
  radicalMeaning?: string;
  layoutSymbol?: string;
  layoutLabel: string;
  etymologyType: HanziEtymologyType;
  etymologyLabel: string;
  semantic?: string;
  phonetic?: string;
  parts: HanziComponentPart[];
  explanationVi: string;
  relatedTitle?: string;
  relatedChars: RelatedHskChar[];
}

export interface FlashcardCharHint {
  charIndex: number;
  layoutLabel: string;
  etymologyLabel: string;
  parts: Array<{ symbol: string; meaning?: string; role: HanziComponentPart['role'] }>;
  fallbackNote?: string;
}

const IDS_LAYOUT_LABELS: Record<string, string> = {
  '⿰': 'Trái – Phải',
  '⿱': 'Trên – Dưới',
  '⿲': 'Trái – Giữa – Phải',
  '⿳': 'Trên – Giữa – Dưới',
  '⿴': 'Bao quanh toàn bộ',
  '⿵': 'Bao trên & 2 bên',
  '⿶': 'Bao dưới & 2 bên',
  '⿷': 'Bao trái, trên & dưới',
  '⿸': 'Bao trên & trái',
  '⿹': 'Bao trên & phải',
  '⿺': 'Bao trái & dưới',
  '⿻': 'Đan xen / Chồng nét',
};

const IDS_ARITY: Record<string, number> = {
  '⿰': 2,
  '⿱': 2,
  '⿲': 3,
  '⿳': 3,
  '⿴': 2,
  '⿵': 2,
  '⿶': 2,
  '⿷': 2,
  '⿸': 2,
  '⿹': 2,
  '⿺': 2,
  '⿻': 2,
};

const rawMap = rawDecompositionJson as unknown as Record<string, RawDecompositionEntry>;

// Lập chỉ mục các chữ đơn HSK 1–3 theo phần chỉ âm (phonetic) và bộ thủ (radical) để gợi ý "Chữ cùng gốc" trong < 1ms
interface RelatedIndex {
  byPhonetic: Map<string, RelatedHskChar[]>;
  byRadical: Map<string, RelatedHskChar[]>;
}

let cachedRelatedIndex: RelatedIndex | null = null;

function getRelatedIndex(): RelatedIndex {
  if (cachedRelatedIndex) return cachedRelatedIndex;

  const byPhonetic = new Map<string, RelatedHskChar[]>();
  const byRadical = new Map<string, RelatedHskChar[]>();
  const singleCharMap = new Map<string, RelatedHskChar>();

  // Thu thập tất cả chữ Hán đơn xuất hiện trong HSK 1–3 (hoặc các từ đơn trong HSK 1–4)
  for (const entry of getLoadedHsk3Entries()) {
    if (entry.hskLevel && entry.hskLevel > 3) continue;
    const chars = extractHanziChars(entry.hanzi);
    if (chars.length === 1) {
      const ch = chars[0];
      if (!singleCharMap.has(ch)) {
        singleCharMap.set(ch, {
          hanzi: ch,
          pinyin: entry.pinyin,
          meaning: entry.meaning.split(/[;,]/)[0].trim(),
          hskLevel: entry.hskLevel,
        });
      }
    }
  }

  // Bổ sung các chữ minh họa trong 60 bộ thủ cốt lõi để bảng chữ cùng gốc thêm phong phú
  for (const rad of CORE_RADICALS_HSK13) {
    for (const ex of rad.examples) {
      if (ex.hanzi.length === 1 && !singleCharMap.has(ex.hanzi)) {
        singleCharMap.set(ex.hanzi, {
          hanzi: ex.hanzi,
          pinyin: ex.pinyin,
          meaning: ex.meaning,
          hskLevel: 2,
        });
      }
    }
  }

  for (const [ch, info] of singleCharMap.entries()) {
    const raw = rawMap[ch];
    if (!raw) continue;
    const [radical, , etymType, , phonetic] = raw;

    if (etymType === 's' && phonetic && phonetic !== ch) {
      const list = byPhonetic.get(phonetic) ?? [];
      list.push(info);
      byPhonetic.set(phonetic, list);
    }

    if (radical && radical !== ch) {
      const list = byRadical.get(radical) ?? [];
      list.push(info);
      byRadical.set(radical, list);
    }
  }

  cachedRelatedIndex = { byPhonetic, byRadical };
  return cachedRelatedIndex;
}

export function getComponentVietnameseMeaning(symbol: string): string | undefined {
  if (!symbol || symbol === '？') return undefined;
  const direct = COMPONENT_VI_MEANINGS[symbol];
  if (direct) return direct;

  const hsk = lookupHsk3Exact(symbol);
  if (hsk?.meaning) {
    const firstPart = hsk.meaning
      .replace(/^\([^)]*\)\s*/, '')
      .split(/[;,]/)[0]
      .trim();
    if (firstPart) return firstPart;
  }
  return undefined;
}

/**
 * Tách cấu trúc IDS (vd: "⿰日青" -> ["日", "青"], "⿱⿱⺍冖子" -> ["⺍", "冖", "子"])
 * thành danh sách thành phần trực quan theo thứ tự đọc.
 */
function parseIdsComponents(decomposition: string, excludeChar: string): string[] {
  if (!decomposition || decomposition === '？') return [];
  const chars = Array.from(decomposition);
  const parts: string[] = [];

  for (const ch of chars) {
    if (IDS_ARITY[ch] !== undefined) continue;
    if (ch === '？' || ch === '?' || ch === excludeChar) continue;
    if (!parts.includes(ch)) {
      parts.push(ch);
    }
  }
  return parts;
}

function mapEtymologyType(code?: string): { type: HanziEtymologyType; label: string } {
  switch (code) {
    case 'p':
      return { type: 'pictographic', label: 'Tượng hình' };
    case 'i':
      return { type: 'ideographic', label: 'Hội ý' };
    case 's':
      return { type: 'pictophonetic', label: 'Hình thanh (Ý + Âm)' };
    default:
      return { type: 'compound', label: 'Cấu tạo chữ' };
  }
}

/**
 * Giải mã & chiết tự hoàn chỉnh 1 chữ Hán đơn (offline 100%, phủ 9.574 chữ Hán).
 */
export function decomposeHanziChar(char: string): HanziDecompositionInfo | null {
  const cleaned = char.trim();
  if (!cleaned) return null;
  const raw = rawMap[cleaned];
  if (!raw) return null;

  const [radical, decomposition, etymCode, semantic, phonetic] = raw;
  const firstSymbol = decomposition ? Array.from(decomposition)[0] : '';
  const layoutSymbol = IDS_LAYOUT_LABELS[firstSymbol] ? firstSymbol : undefined;
  const layoutLabel = layoutSymbol ? IDS_LAYOUT_LABELS[layoutSymbol] : 'Đơn thể';

  const { type: etymologyType, label: etymologyLabel } = mapEtymologyType(etymCode);
  const rawParts = parseIdsComponents(decomposition, cleaned);

  const orderedSymbols: string[] = [...rawParts];
  if (semantic && semantic !== cleaned && !orderedSymbols.includes(semantic)) {
    orderedSymbols.unshift(semantic);
  }
  if (phonetic && phonetic !== cleaned && !orderedSymbols.includes(phonetic)) {
    orderedSymbols.push(phonetic);
  }

  const parts: HanziComponentPart[] = orderedSymbols.map((sym) => {
    let role: HanziComponentPart['role'] = 'part';
    if (semantic && sym === semantic) {
      role = 'semantic';
    } else if (phonetic && sym === phonetic) {
      role = 'phonetic';
    } else if (radical && sym === radical) {
      role = 'radical';
    }

    return {
      symbol: sym,
      meaning: getComponentVietnameseMeaning(sym),
      pinyin: role === 'phonetic' ? autoGeneratePinyin(sym) || undefined : undefined,
      role,
    };
  });

  const radicalMeaning = getComponentVietnameseMeaning(radical);

  // Sinh câu giải thích tiếng Việt tự nhiên, dễ liên tưởng
  let explanationVi = '';
  if (etymologyType === 'pictophonetic' && (semantic || phonetic)) {
    const semPart = semantic
      ? `${semantic}${getComponentVietnameseMeaning(semantic) ? ` (${getComponentVietnameseMeaning(semantic)})` : ''}`
      : '';
    const phoPinyin = phonetic ? autoGeneratePinyin(phonetic) : '';
    const phoPart = phonetic
      ? `${phonetic}${phoPinyin ? ` (${phoPinyin})` : ''}`
      : '';
    if (semPart && phoPart) {
      explanationVi = `Chữ Hình thanh: bộ ${semPart} gợi ý nghĩa, kết hợp phần ${phoPart} gợi cách đọc.`;
    } else if (semPart) {
      explanationVi = `Chữ Hình thanh: mang bộ ${semPart} gợi ý nghĩa.`;
    } else {
      explanationVi = `Chữ Hình thanh: phần ${phoPart} gợi âm đọc.`;
    }
  } else if (etymologyType === 'ideographic' && parts.length >= 2) {
    const joined = parts
      .map((p) => (p.meaning ? `${p.symbol} (${p.meaning})` : p.symbol))
      .join(' + ');
    explanationVi = `Chữ Hội ý: ghép ý nghĩa của ${joined} để tạo nghĩa chung.`;
  } else if (etymologyType === 'pictographic') {
    explanationVi = radicalMeaning
      ? `Chữ Tượng hình gốc: mô phỏng hình dáng trực quan của "${radicalMeaning}".`
      : 'Chữ Tượng hình gốc: mô phỏng trực tiếp hình dáng sự vật trong thực tế.';
  } else if (parts.length >= 2) {
    const joined = parts
      .map((p) => (p.meaning ? `${p.symbol} (${p.meaning})` : p.symbol))
      .join(' + ');
    explanationVi = `Bố cục ${layoutLabel.toLowerCase()}, ghép từ ${joined}.`;
  } else if (radical) {
    explanationVi = radicalMeaning
      ? `Chữ đơn thể gắn với bộ thủ ${radical} (${radicalMeaning}).`
      : `Chữ đơn thể thuộc bộ thủ ${radical}.`;
  }

  // Tìm chữ cùng âm gốc (ưu tiên với Hình thanh) hoặc cùng bộ thủ trong HSK 1–3
  const idx = getRelatedIndex();
  let relatedTitle: string | undefined;
  let relatedChars: RelatedHskChar[] = [];

  if (etymologyType === 'pictophonetic' && phonetic) {
    const samePhonetic = (idx.byPhonetic.get(phonetic) ?? []).filter((c) => c.hanzi !== cleaned);
    if (samePhonetic.length > 0) {
      const phoPy = autoGeneratePinyin(phonetic);
      relatedTitle = `Cùng gốc âm "${phonetic}"${phoPy ? ` (${phoPy})` : ''} trong HSK 1–3`;
      relatedChars = samePhonetic.slice(0, 6);
    }
  }

  if (relatedChars.length === 0 && radical) {
    const sameRadical = (idx.byRadical.get(radical) ?? []).filter((c) => c.hanzi !== cleaned);
    if (sameRadical.length > 0) {
      relatedTitle = `Cùng bộ thủ "${radical}"${radicalMeaning ? ` (${radicalMeaning})` : ''} trong HSK 1–3`;
      relatedChars = sameRadical.slice(0, 6);
    }
  }

  return {
    char: cleaned,
    radical,
    radicalMeaning,
    layoutSymbol,
    layoutLabel,
    etymologyType,
    etymologyLabel,
    semantic: semantic || undefined,
    phonetic: phonetic || undefined,
    parts,
    explanationVi,
    relatedTitle,
    relatedChars,
  };
}

/**
 * Tạo "Gợi ý bộ thủ" không lộ đáp án cho mặt trước Flashcard (đặc biệt ở Pinyin + Nghĩa → Hán).
 * Tuyệt đối không bao giờ hiện lại chính ký tự chữ Hán cần đoán!
 */
export function buildFlashcardRadicalHint(hanziWord: string): FlashcardCharHint[] {
  const chars = extractHanziChars(hanziWord);
  return chars.map((ch, idx) => {
    const info = decomposeHanziChar(ch);
    if (!info) {
      return {
        charIndex: idx + 1,
        layoutLabel: 'Chữ Hán',
        etymologyLabel: 'Cấu tạo chữ',
        parts: [],
        fallbackNote: 'Chữ đơn thể — hãy hình dung nét cơ bản rồi lật kiểm tra.',
      };
    }

    // Lọc tuyệt đối mọi phần tử trùng với chính ký tự đích để không lộ đáp án
    const safeParts = info.parts
      .filter((p) => p.symbol !== ch)
      .map((p) => ({
        symbol: p.symbol,
        meaning: p.meaning,
        role: p.role,
      }));

    if (safeParts.length === 0) {
      return {
        charIndex: idx + 1,
        layoutLabel: info.layoutLabel,
        etymologyLabel: info.etymologyLabel,
        parts: [],
        fallbackNote: info.radicalMeaning
          ? `Chữ gốc (${info.etymologyLabel.toLowerCase()}) biểu thị "${info.radicalMeaning}".`
          : `Chữ đơn thể (${info.etymologyLabel.toLowerCase()}), không tách thêm bộ nhỏ.`,
      };
    }

    return {
      charIndex: idx + 1,
      layoutLabel: info.layoutLabel,
      etymologyLabel: info.etymologyLabel,
      parts: safeParts,
    };
  });
}
