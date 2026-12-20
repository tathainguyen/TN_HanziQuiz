import HanziWriter, { type CharacterJson } from 'hanzi-writer';

const BUCKET_COUNT = 32;
const STROKE_CACHE_PREFIX = 'tn_hanzi_stroke_v1_';

const bucketMemoryCache = new Map<number, Promise<Record<string, CharacterJson> | null>>();
const charMemoryCache = new Map<string, CharacterJson>();

async function decodeMaybeGzippedBucket(res: Response): Promise<Record<string, CharacterJson> | null> {
  try {
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.length < 2) return null;

    // Kiểm tra 2 byte đầu chuẩn gzip (0x1f 0x8b): tương thích cả khi server/browser đã tự giải nén
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (typeof DecompressionStream === 'undefined') return null;
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const text = await new Response(stream).text();
      return JSON.parse(text) as Record<string, CharacterJson>;
    }

    const text = new TextDecoder('utf-8').decode(bytes);
    return JSON.parse(text) as Record<string, CharacterJson>;
  } catch {
    return null;
  }
}

async function loadBucket(bucketIndex: number): Promise<Record<string, CharacterJson> | null> {
  const cachedPromise = bucketMemoryCache.get(bucketIndex);
  if (cachedPromise) return cachedPromise;

  const loader = (async (): Promise<Record<string, CharacterJson> | null> => {
    // 1. Trong Electron PC (file://): đọc trực tiếp qua IPC tránh hạn chế fetch file://
    if (typeof window !== 'undefined' && window.electronApp?.readStrokeBucket) {
      try {
        const data = await window.electronApp.readStrokeBucket(bucketIndex);
        if (data && typeof data === 'object') {
          return data as Record<string, CharacterJson>;
        }
      } catch {
        // fallback xuống fetch / CDN
      }
    }

    // 2. Trong Web / PWA / Capacitor Android (https://localhost): tải file .json.gz nội bộ đóng gói sẵn
    const filename = `b${String(bucketIndex).padStart(2, '0')}.json.gz`;
    const urls = [`./data/strokes/${filename}`, `/data/strokes/${filename}`];

    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const parsed = await decodeMaybeGzippedBucket(res);
        if (parsed) return parsed;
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
 * Tải dữ liệu nét chữ Hán (ưu tiên bộ 9.574 chữ nén offline đóng gói sẵn trong app,
 * dự phòng cache localStorage và CDN cho chữ cực hiếm).
 */
export async function loadHanziStrokeData(char: string): Promise<CharacterJson> {
  const existing = charMemoryCache.get(char);
  if (existing) return existing;

  // 1. Thử lấy từ 32 bucket nén offline (~9.574 chữ Hán đóng gói sẵn)
  const bucketIdx = char.charCodeAt(0) % BUCKET_COUNT;
  const bucket = await loadBucket(bucketIdx);
  if (bucket && bucket[char]) {
    charMemoryCache.set(char, bucket[char]);
    return bucket[char];
  }

  // 2. Dự phòng cache localStorage (nếu đã tải chữ hiếm trước đó)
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

  // 3. Dự phòng cuối cùng: tải từ CDN hanzi-writer-data
  const remoteData = (await HanziWriter.loadCharacterData(char)) as CharacterJson;
  charMemoryCache.set(char, remoteData);
  try {
    window.localStorage.setItem(key, JSON.stringify(remoteData));
  } catch {
    // ignore quota error
  }
  return remoteData;
}
