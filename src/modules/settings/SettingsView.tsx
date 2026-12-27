import { Capacitor } from '@capacitor/core';
import {
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Database,
  Download,
  Layers,
  Share2,
  Smartphone,
  Upload,
  Volume2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import type { StudyModeDescriptor } from '../../core/interfaces/repositories';
import type { AppBackupPayload } from '../../core/models/vocab';
import {
  SPEECH_RATE_PRESETS,
  audioProvider,
  useSpeechRate,
} from '../../services/audio/webSpeechAudio';
import {
  copyBackupJsonToClipboard,
  exportBackupToDevice,
} from '../../services/storage/backupTransfer';
import { db } from '../../services/storage/db';
import { vocabRepository } from '../../services/storage/indexedDbRepository';
import { Modal } from '../../shared/components/Modal';

const STUDY_MODES_ROADMAP: StudyModeDescriptor[] = [
  {
    id: 'library_decks',
    name: 'Kho từ vựng chung & Quản lý Bộ từ',
    description:
      'Lưu trữ tập trung, tìm kiếm không dấu, chọn từ từ Kho vào nhiều Bộ từ không trùng lặp.',
    minWords: 1,
    status: 'active',
  },
  {
    id: 'multiple_choice',
    name: 'Trắc nghiệm đa chiều (Hán ↔ Pinyin ↔ Nghĩa)',
    description:
      'Tạo đề ngẫu nhiên, đảo câu Fisher-Yates, đáp án nhiễu thông minh, câu ví dụ & ôn từ sai.',
    minWords: 2,
    status: 'active',
  },
  {
    id: 'hanzi_writer',
    name: 'Tập viết, Giải mã Chiết tự & 60 Bộ thủ HSK 1–3',
    description:
      'Đóng gói sẵn 9.574 chữ nét viết & chiết tự offline (Hình thanh/Hội ý/Tượng hình), mẹo liên tưởng cá nhân, cùng bộ 60 bộ thủ có Lật thẻ & Trắc nghiệm riêng.',
    minWords: 1,
    status: 'active',
  },
  {
    id: 'flashcard',
    name: 'Flashcard lật thẻ & Ôn tập ngắt quãng (SRS)',
    description:
      'Thẻ lật 3D học chữ Hán theo 11 chiều (kèm Pinyin + Nghĩa → Hán), đánh giá thuộc/chưa thuộc và lọc từ cần ôn SRS.',
    minWords: 1,
    status: 'active',
  },
];

export function SettingsView() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [importingPaste, setImportingPaste] = useState(false);
  const [speechRate, setSpeechRate] = useSpeechRate();

  const isNativeMobile = Capacitor.isNativePlatform();

  const stats = useLiveQuery(async () => {
    const [decks, vocabs] = await Promise.all([db.decks.toArray(), db.vocabs.toArray()]);
    const activeDecks = decks.filter((d) => !d.deletedAt);
    const activeVocabs = vocabs.filter((v) => !v.deletedAt);
    const totalReviews = activeVocabs.reduce(
      (sum, v) => sum + (v.progress?.correctCount ?? 0) + (v.progress?.wrongCount ?? 0),
      0,
    );
    return {
      decksCount: activeDecks.length,
      vocabsCount: activeVocabs.length,
      totalReviews,
    };
  }, []);

  const handleExport = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    setExporting(true);
    try {
      const payload = await vocabRepository.exportBackup();
      const result = await exportBackupToDevice(payload);
      setStatusMessage(result.message);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể xuất file sao lưu. Thử sao chép mã JSON.',
      );
    } finally {
      setExporting(false);
    }
  };

  const handleCopyJson = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const payload = await vocabRepository.exportBackup();
      await copyBackupJsonToClipboard(payload);
      setStatusMessage(
        `Đã sao chép mã JSON (${payload.decks.length} bộ từ, ${payload.items.length} từ) vào bộ nhớ tạm! Bạn có thể dán gửi qua Zalo/Telegram sang máy kia.`,
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không sao chép được mã JSON.');
    }
  };

  const importJsonString = async (rawText: string) => {
    const parsed = JSON.parse(rawText) as AppBackupPayload;
    const result = await vocabRepository.importBackup(parsed, 'merge');
    setStatusMessage(
      `Đã khôi phục thành công ${result.decksCount} bộ từ và ${result.itemsCount} từ vựng (chế độ gộp dữ liệu).`,
    );
  };

  const handleImportFile = async (file: File) => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const text = await file.text();
      await importJsonString(text);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không đọc được file sao lưu JSON.');
    }
  };

  const handleImportPastedJson = async () => {
    if (!pastedJson.trim()) return;
    setStatusMessage(null);
    setErrorMessage(null);
    setImportingPaste(true);
    try {
      await importJsonString(pastedJson.trim());
      setPastedJson('');
      setPasteModalOpen(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Mã JSON không đúng định dạng sao lưu của TN HanziQuiz.',
      );
    } finally {
      setImportingPaste(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Cài đặt & Dữ liệu
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Tùy chỉnh tốc độ đọc phát âm, sao lưu/chuyển dữ liệu PC ↔ Điện thoại bằng file hoặc mã JSON và quản lý ứng dụng.
        </p>
      </div>

      {/* Thống kê dữ liệu cục bộ */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-2xl font-extrabold text-slate-900">{stats?.decksCount ?? 0}</p>
          <p className="text-xs font-medium text-slate-500">Bộ từ vựng</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-2xl font-extrabold text-sky-700">{stats?.vocabsCount ?? 0}</p>
          <p className="text-xs font-medium text-slate-500">Tổng số từ</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-2xl font-extrabold text-emerald-600">{stats?.totalReviews ?? 0}</p>
          <p className="text-xs font-medium text-slate-500">Lượt trả lời</p>
        </div>
      </div>

      {/* Điều chỉnh tốc độ đọc phát âm (TTS) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-sky-600" />
            <h2 className="text-base font-bold text-slate-900">Tốc độ đọc phát âm tiếng Trung</h2>
          </div>
          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
            Hiện tại: {speechRate}x
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Áp dụng đồng bộ cho toàn bộ nút loa trong Kho từ vựng, Lật thẻ, Trắc nghiệm và Tập viết. Bạn cũng có thể bấm trực tiếp nút tốc độ ngay cạnh nút loa để đổi nhanh.
        </p>

        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 text-xs font-semibold text-slate-500">0.4x</span>
            <input
              type="range"
              min={0.4}
              max={1.6}
              step={0.05}
              value={speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-sky-600"
            />
            <span className="w-10 text-right text-xs font-semibold text-slate-500">1.6x</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SPEECH_RATE_PRESETS.map((preset) => {
              const active = Math.abs(speechRate - preset.value) < 0.03;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    setSpeechRate(preset.value);
                    audioProvider.speak('你好，我喜欢学习中文。', preset.value);
                  }}
                  title={preset.title}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700'
                  }`}
                >
                  {preset.label} · {preset.title.split(' ')[0]}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => audioProvider.speak('你好，很高兴认识你！', speechRate)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Nghe thử
            </button>
          </div>
        </div>
      </section>

      {/* Sao lưu & Khôi phục PC <-> Mobile */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-sky-600" />
          <h2 className="text-base font-bold text-slate-900">
            Sao lưu & Chuyển máy PC ↔ Mobile (JSON)
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {isNativeMobile
            ? 'Trên điện thoại, bấm "Lưu & Chia sẻ file (.json)" sẽ lưu bản sao vào thư mục Documents/TN_HanziQuiz và mở hộp thoại chia sẻ để bạn gửi ngay qua Zalo / Google Drive / Tệp. Hoặc dùng "Sao chép / Dán mã JSON" cực nhanh.'
            : 'Ứng dụng chạy hoàn toàn Local trên thiết bị (không dùng server ngoài). Khi đổi điện thoại hoặc đồng bộ PC ↔ Mobile, bạn có thể xuất/nhập file .json hoặc sao chép/dán mã JSON trực tiếp.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            {isNativeMobile ? <Share2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            {exporting
              ? 'Đang xuất...'
              : isNativeMobile
                ? 'Lưu & Chia sẻ file (.json)'
                : 'Xuất file sao lưu (.json)'}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            Nhập file (.json)
          </button>

          <button
            type="button"
            onClick={() => void handleCopyJson()}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
          >
            <Copy className="h-4 w-4" />
            Sao chép mã JSON
          </button>

          <button
            type="button"
            onClick={() => {
              setPastedJson('');
              setPasteModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ClipboardPaste className="h-4 w-4" />
            Dán mã JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleImportFile(file);
                e.target.value = '';
              }
            }}
          />
        </div>

        {statusMessage && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {errorMessage}
          </div>
        )}
      </section>

      {/* Thông tin phiên bản PC & Android */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-sky-600" />
            <h2 className="text-base font-bold text-slate-900">
              Ứng dụng Windows PC & Android
            </h2>
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
            v1.7.0
          </span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="font-bold text-slate-900">Windows PC (.exe Portable)</p>
            <p className="mt-1 leading-relaxed">
              Mở chạy trực tiếp không cần cài đặt. Đồng bộ 100% kho <strong>3.189 từ HSK 3.0 (Cấp 1–4)</strong>, <strong>9.574 nét chữ offline</strong> và giọng đọc MP3 chuẩn.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="font-bold text-slate-900">Điện thoại Android (.apk)</p>
            <p className="mt-1 leading-relaxed">
              Cài trực tiếp file <code>.apk</code> từ GitHub Releases. Dùng chung bộ từ điển HSK 3.0, bộ nét chữ offline và động cơ giọng đọc giống hệt bản PC.
            </p>
          </div>
        </div>
      </section>

      {/* Kiến trúc mở - Các module học tập */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-sky-600" />
          <h2 className="text-base font-bold text-slate-900">Kiến trúc mở — Danh sách Module</h2>
        </div>
        <div className="mt-3 space-y-2.5">
          {STUDY_MODES_ROADMAP.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-3.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{m.name}</p>
                <p className="text-xs text-slate-500">{m.description}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  m.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {m.status === 'active' ? 'Đang hoạt động' : 'Sẵn sàng mở rộng'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Dán mã JSON để nhập nhanh không cần tìm file */}
      <Modal
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        title="Nhập dữ liệu bằng mã JSON"
        subtitle="Dán đoạn mã JSON đã sao chép từ máy kia (chế độ gộp an toàn, không xóa từ hiện có)"
      >
        <div className="space-y-4">
          <textarea
            rows={8}
            value={pastedJson}
            onChange={(e) => setPastedJson(e.target.value)}
            placeholder='Dán nội dung bắt đầu bằng {"schemaVersion": 1, "app": "TN_HanziQuiz", ...}'
            className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPasteModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={importingPaste || !pastedJson.trim()}
              onClick={() => void handleImportPastedJson()}
              className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              {importingPaste ? 'Đang nhập...' : 'Nhập dữ liệu'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
