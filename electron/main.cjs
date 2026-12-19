const { app, BrowserWindow, ipcMain, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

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

  // 1. Đọc từ cache đĩa nếu đã từng nghe từ này
  try {
    const cached = await fs.readFile(cacheFile);
    if (cached.byteLength > 400) {
      return `data:audio/mpeg;base64,${cached.toString('base64')}`;
    }
  } catch {
    // Chưa có trong cache
  }

  // 2. Tải từ nguồn âm thanh tiếng Trung (ưu tiên Google TTS -> dự phòng Youdao TTS)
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

ipcMain.handle('tts:fetch-chinese-audio', async (_event, text) => {
  return getChineseAudioDataUrl(text);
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

  // Mở liên kết ngoài bằng trình duyệt mặc định của hệ thống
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
