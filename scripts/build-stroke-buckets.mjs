import fs from 'node:fs';
import path from 'node:path';

const BUCKET_COUNT = 32;
const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'node_modules', 'hanzi-writer-data');
const OUT_DIR = path.join(ROOT, 'public', 'data', 'strokes');
const STAMP_FILE = path.join(OUT_DIR, '.ready-json-v2');

function main() {
  if (!fs.existsSync(SRC_DIR)) {
    console.warn('[stroke-buckets] hanzi-writer-data chưa được cài đặt, bỏ qua tạo bucket offline.');
    return;
  }

  // Nếu đã tạo đủ 32 file JSON thuần rồi thì bỏ qua để chạy dev/build tức thì
  if (fs.existsSync(STAMP_FILE)) {
    const existing = fs.readdirSync(OUT_DIR).filter((f) => /^b\d{2}\.json$/.test(f));
    if (existing.length === BUCKET_COUNT) {
      return;
    }
  }

  const allJsonPath = path.join(SRC_DIR, 'all.json');
  let charMap;

  if (fs.existsSync(allJsonPath)) {
    charMap = JSON.parse(fs.readFileSync(allJsonPath, 'utf8'));
  } else {
    charMap = {};
    const files = fs
      .readdirSync(SRC_DIR)
      .filter((f) => f.endsWith('.json') && f !== 'package.json');
    for (const file of files) {
      const ch = file.slice(0, -5);
      if (ch.length === 1) {
        charMap[ch] = JSON.parse(fs.readFileSync(path.join(SRC_DIR, file), 'utf8'));
      }
    }
  }

  const buckets = Array.from({ length: BUCKET_COUNT }, () => ({}));
  let totalChars = 0;

  for (const [ch, data] of Object.entries(charMap)) {
    if (ch.length !== 1) continue;
    const idx = ch.charCodeAt(0) % BUCKET_COUNT;
    buckets[idx][ch] = data;
    totalChars += 1;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Dọn sạch các file .json.gz cũ (nếu còn từ phiên bản trước) để tránh Android aapt2 xung đột
  for (const oldFile of fs.readdirSync(OUT_DIR)) {
    if (oldFile.endsWith('.gz') || oldFile === '.ready') {
      fs.unlinkSync(path.join(OUT_DIR, oldFile));
    }
  }

  let totalBytes = 0;

  for (let i = 0; i < BUCKET_COUNT; i++) {
    const filename = `b${String(i).padStart(2, '0')}.json`;
    const jsonText = JSON.stringify(buckets[i]);
    fs.writeFileSync(path.join(OUT_DIR, filename), jsonText, 'utf8');
    totalBytes += Buffer.byteLength(jsonText, 'utf8');
  }

  fs.writeFileSync(STAMP_FILE, `${totalChars}\n`, 'utf8');
  console.log(
    `[stroke-buckets] Đã tạo ${BUCKET_COUNT} file JSON thuần cho ${totalChars} chữ Hán (${(totalBytes / 1024 / 1024).toFixed(2)} MB, APK/EXE sẽ tự nén lại khi đóng gói).`,
  );
}

main();
