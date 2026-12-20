const { app, BrowserWindow, ipcMain, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');

// Đảm bảo chỉ chạy 1 cửa sổ ứng dụng cùng lúc
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;

async function fetchBufferWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.8',
      },
    });
    if (!response.ok) return null;
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength < 400) return null;
    if (contentType && !contentType.includes('audio') && !contentType.includes('octet-stream')) {
      return null;
    }
    return Buffer.from(arrayBuffer);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tải phát âm tiếng Trung chuẩn (zh-CN) cho ứng dụng Desktop Electron
 * và lưu cache MP3 cục bộ trong userData để phát lại tức thì / dùng offline.
 */
async function getChineseAudioDataUrl(rawText) {
  const text = String(rawText || '').trim().slice(0, 120);
  if (!text) return null;

  const cacheDir = path.join(app.getPath('userData'), 'tts-cache');
  const hash = crypto.createHash('sha1').update(text).digest('hex');
  const cacheFile = path.join(cacheDir, `${hash}.mp3`);

  try {
    const cached = await fs.readFile(cacheFile);
    if (cached.byteLength > 400) {
      return `data:audio/mpeg;base64,${cached.toString('base64')}`;
    }
  } catch {
    // Chưa có trong cache
  }

  const encoded = encodeURIComponent(text);
  const endpoints = [
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encoded}`,
    `https://dict.youdao.com/dictvoice?audio=${encoded}&le=zh`,
  ];

  for (const url of endpoints) {
    const buffer = await fetchBufferWithTimeout(url);
    if (buffer) {
      try {
        await fs.mkdir(cacheDir, { recursive: true });
        await fs.writeFile(cacheFile, buffer);
      } catch {
        // Bỏ qua lỗi ghi cache, vẫn trả âm thanh để phát ngay
      }
      return `data:audio/mpeg;base64,${buffer.toString('base64')}`;
    }
  }

  return null;
}

/**
 * Đọc bucket nét chữ Hán nén gzip đóng gói sẵn trong dist/data/strokes/ (tránh lỗi fetch file:// trong Electron).
 */
async function readStrokeBucket(bucketIndex) {
  const idx = Number(bucketIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= 32) return null;
  const filename = `b${String(idx).padStart(2, '0')}.json.gz`;
  const candidates = [
    path.join(__dirname, '..', 'dist', 'data', 'strokes', filename),
    path.join(__dirname, '..', 'public', 'data', 'strokes', filename),
  ];

  for (const filePath of candidates) {
    try {
      const gzBuffer = await fs.readFile(filePath);
      const jsonText = zlib.gunzipSync(gzBuffer).toString('utf8');
      return JSON.parse(jsonText);
    } catch {
      // Thử đường dẫn tiếp theo
    }
  }
  return null;
}

/**
 * Dịch nhanh Trung -> Việt dự phòng cho các từ hiếm không nằm trong từ điển offline nhúng sẵn.
 */
async function translateZhToVi(rawText) {
  const text = String(rawText || '').trim().slice(0, 120);
  if (!text) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=vi&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const translated = data[0]
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    return translated || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

ipcMain.handle('tts:fetch-chinese-audio', async (_event, text) => {
  return getChineseAudioDataUrl(text);
});

ipcMain.handle('hanzi:read-stroke-bucket', async (_event, bucketIndex) => {
  return readStrokeBucket(bucketIndex);
});

ipcMain.handle('dict:translate-zh-vi', async (_event, text) => {
  return translateZhToVi(text);
});

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 420,
    minHeight: 640,
    title: 'TN HanziQuiz — Học Từ Vựng & Viết Chữ Hán',
    backgroundColor: '#f3f7fb',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.ELECTRON_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
