import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { AppBackupPayload } from '../../core/models/vocab';

export interface ExportBackupResult {
  filename: string;
  message: string;
  savedPath?: string;
}

/**
 * Xuất file sao lưu JSON chuẩn theo từng nền tảng:
 * - Android (.apk): Ghi file thật qua Capacitor Filesystem (lưu bản sao vào Documents/TN_HanziQuiz
 *   nếu máy cho phép + ghi file vào Cache) rồi mở bảng Chia sẻ gốc của Android (Share Sheet)
 *   để người dùng gửi qua Zalo/Drive/Telegram hoặc lưu vào Tệp (Files).
 * - Windows PC (.exe) & Web: Tải trực tiếp bằng trình tải file chuẩn.
 */
export async function exportBackupToDevice(
  payload: AppBackupPayload,
): Promise<ExportBackupResult> {
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `tn-hanziquiz-backup-${dateStr}.json`;
  const jsonText = JSON.stringify(payload, null, 2);
  const statsText = `${payload.decks.length} bộ từ và ${payload.items.length} từ vựng`;

  if (Capacitor.isNativePlatform()) {
    // 1. Ghi vào Cache để chia sẻ qua FileProvider (không cần quyền bộ nhớ đặc biệt trên Android 10–15)
    const cacheFile = await Filesystem.writeFile({
      path: filename,
      data: jsonText,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });

    // 2. Đồng thời thử lưu thêm 1 bản vào Documents/TN_HanziQuiz/ để người dùng mở trực tiếp trong Quản lý tệp
    let savedToDocuments = false;
    try {
      await Filesystem.writeFile({
        path: `TN_HanziQuiz/${filename}`,
        data: jsonText,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      savedToDocuments = true;
    } catch {
      savedToDocuments = false;
    }

    // 3. Mở bảng Chia sẻ gốc của Android để lưu vào Files / Google Drive hoặc gửi thẳng sang Zalo/Telegram
    let shareDismissed = false;
    try {
      await Share.share({
        title: filename,
        dialogTitle: 'Lưu hoặc gửi file sao lưu JSON',
        files: [cacheFile.uri],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('cancel') || msg.includes('dismiss')) {
        shareDismissed = true;
      } else if (!savedToDocuments) {
        throw new Error(
          'Không mở được hộp thoại chia sẻ trên thiết bị này. Bạn có thể dùng nút "Sao chép mã JSON" ngay bên cạnh.',
        );
      }
    }

    if (savedToDocuments) {
      return {
        filename,
        savedPath: `Documents/TN_HanziQuiz/${filename}`,
        message: shareDismissed
          ? `Đã lưu file tại thư mục Documents/TN_HanziQuiz/${filename} (${statsText}).`
          : `Đã lưu file tại Documents/TN_HanziQuiz/${filename} và mở chia sẻ (${statsText}).`,
      };
    }

    return {
      filename,
      message: shareDismissed
        ? 'Bạn đã đóng hộp thoại chia sẻ. Hãy bấm lại và chọn "Lưu vào Tệp / Drive / Zalo" hoặc dùng nút "Sao chép mã JSON".'
        : `Đã tạo file ${filename} (${statsText}) để bạn lưu hoặc gửi qua ứng dụng khác.`,
    };
  }

  // Windows PC (.exe) & Trình duyệt Web
  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);

  return {
    filename,
    message: `Đã xuất file ${filename} gồm ${statsText}.`,
  };
}

/**
 * Sao chép toàn bộ JSON sao lưu vào clipboard (hoạt động trên Android, PC và Web).
 */
export async function copyBackupJsonToClipboard(payload: AppBackupPayload): Promise<void> {
  const jsonText = JSON.stringify(payload, null, 2);

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(jsonText);
      return;
    } catch {
      // Fallback sang textarea copy bên dưới
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = jsonText;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Không thể sao chép vào bộ nhớ tạm trên thiết bị này.');
  }
}
