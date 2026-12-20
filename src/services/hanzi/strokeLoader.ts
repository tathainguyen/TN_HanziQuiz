import HanziWriter, { type CharacterJson } from 'hanzi-writer';

const BUCKET_COUNT = 32;
const STROKE_CACHE_PREFIX = 'tn_hanzi_stroke_v1_';

const bucketMemoryCache = new Map<number, Promise<Record<string, CharacterJson> | null>>();
const charMemoryCache = new Map<string, CharacterJson>();

async function loadBucket(bucketIndex: number): Promise<Record<string, CharacterJson> | null> {
  const cachedPromise = bucketMemoryCache.get(bucketIndex);
  if (cachedPromise) return cachedPromise;

  const loader = (async (): Promise<Record<string, CharacterJson> | null> => {
    // 1. Trên Windows PC Electron (file://): đọc trực tiếp file JSON thuần qua IPC
    if (typeof window !== 'undefined' && window.electronApp?.readStrokeBucket) {
      try {
        const data = await window.electronApp.readStrokeBucket(bucketIndex);
        if (data && typeof data === 'object') {
          return data as Record<string, CharacterJson>;
        }
      } catch {
        // fallback xuống fetch
      }
    }

    // 2. Trên Android APK (https://localhost): tải trực tiếp file JSON thuần (không .gz, không cần DecompressionStream)
    const filename = `b${String(bucketIndex).padStart(2, '0')}.json`;
    const urls = [`./data/strokes/${filename}`, `/data/strokes/${filename}`];

    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const parsed = (await res.json()) as Record<string, CharacterJson>;
        if (parsed && typeof parsed === 'object') return parsed;
      } catch {
        // thử url tiếp theo
      }
    }

    return null;
  })();

  bucketMemoryCache.set(bucketIndex, loader);
  const result = await loader;
  if (!result) {
    bucketMemoryCache.delete(bucketIndex);
  }
  return result;
}

/**
 * Tải dữ liệu nét chữ Hán (ưu tiên bộ 9.574 chữ JSON thuần đóng gói sẵn trong PC .exe & Android .apk,
 * dự phòng cache localStorage và CDN cho chữ cực hiếm ngoài bảng 9.574 chữ).
 */
export async function loadHanziStrokeData(char: string): Promise<CharacterJson> {
  const existing = charMemoryCache.get(char);
  if (existing) return existing;

  // 1. Lấy từ 32 gói JSON thuần offline (~9.574 chữ Hán đóng gói sẵn)
  const bucketIdx = char.charCodeAt(0) % BUCKET_COUNT;
  const bucket = await loadBucket(bucketIdx);
  if (bucket && bucket[char]) {
    charMemoryCache.set(char, bucket[char]);
    return bucket[char];
  }

  // 2. Dự phòng cache localStorage (nếu đã tải chữ cực hiếm trước đó)
  const key = `${STROKE_CACHE_PREFIX}${char}`;
  try {
    const cached = window.localStorage.getItem(key);
    if (cached) {
      const parsed = JSON.parse(cached) as CharacterJson;
      charMemoryCache.set(char, parsed);
      return parsed;
    }
  } catch {
    // ignore storage read error
  }

  // 3. Dự phòng cuối cùng: tải từ CDN hanzi-writer-data cho chữ cực hiếm
  const remoteData = (await HanziWriter.loadCharacterData(char)) as CharacterJson;
  charMemoryCache.set(char, remoteData);
  try {
    window.localStorage.setItem(key, JSON.stringify(remoteData));
  } catch {
    // ignore quota error
  }
  return remoteData;
}
