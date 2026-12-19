import { CheckCircle2, Database, Download, Layers, Smartphone, Upload, Volume2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import type { StudyModeDescriptor } from '../../core/interfaces/repositories';
import type { AppBackupPayload } from '../../core/models/vocab';
import {
  SPEECH_RATE_PRESETS,
  audioProvider,
  useSpeechRate,
} from '../../services/audio/webSpeechAudio';
import { db } from '../../services/storage/db';
import { vocabRepository } from '../../services/storage/indexedDbRepository';

const STUDY_MODES_ROADMAP: StudyModeDescriptor[] = [
  {
    id: 'multiple_choice',
    name: 'Trắc nghiệm đa chiều (Hán ↔ Pinyin ↔ Nghĩa)',
    description: 'Tạo đề ngẫu nhiên, đảo câu Fisher-Yates, đáp án nhiễu thông minh, ôn từ sai.',
    minWords: 2,
    status: 'active',
  },
  {
    id: 'hanzi_writer',
    name: 'Xem thứ tự nét & Tập viết chữ Hán (Hanzii-style)',
    description: 'Tách từng chữ đơn, khung chữ Mễ xanh dịu mắt, tô màu bộ thủ và chấm nét tương tác.',
    minWords: 1,
    status: 'active',
  },
  {
    id: 'flashcard',
    name: 'Flashcard lật thẻ & Ôn tập ngắt quãng (SRS)',
    description: 'Module mở rộng đã chừa sẵn dữ liệu SRS trong mỗi từ vựng.',
    minWords: 1,
    status: 'coming_soon',
  },
  {
    id: 'listening_typing',
    name: 'Nghe chọn từ & Tự luận gõ Pinyin',
    description: 'Cắm thêm vào Study Modes Registry mà không ảnh hưởng dữ liệu hiện tại.',
    minWords: 4,
    status: 'coming_soon',
  },
];

export function SettingsView() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speechRate, setSpeechRate] = useSpeechRate();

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
    const payload = await vocabRepository.exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `tn-hanziquiz-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(
      `Đã xuất file sao lưu gồm ${payload.decks.length} bộ từ và ${payload.items.length} từ vựng.`,
    );
  };

  const handleImportFile = async (file: File) => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppBackupPayload;
      const result = await vocabRepository.importBackup(parsed, 'merge');
      setStatusMessage(
        `Đã khôi phục thành công ${result.decksCount} bộ từ và ${result.itemsCount} từ vựng (chế độ gộp dữ liệu).`,
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không đọc được file sao lưu JSON.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Dữ liệu & Mở rộng
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Chạy hoàn toàn Local không cần Database ngoài — sao lưu & chuyển bộ từ giữa PC và điện thoại bằng file JSON.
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
          Áp dụng đồng bộ cho toàn bộ nút loa trong Kho từ vựng, Trắc nghiệm và Tập viết. Bạn cũng có thể bấm trực tiếp nút tốc độ ngay cạnh nút loa để đổi nhanh.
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
          <h2 className="text-base font-bold text-slate-900">Sao lưu & Chuyển máy PC ↔ Mobile (JSON)</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Ứng dụng chạy hoàn toàn <strong>Local trên thiết bị</strong> (không dùng server hay database đám mây). Khi đổi điện thoại hoặc đồng bộ từ PC sang điện thoại, chỉ cần bấm xuất file <code>.json</code> và nhập lại bên máy mới.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            <Download className="h-4 w-4" />
            Xuất file sao lưu (.json)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            Nhập file sao lưu (.json)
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
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {errorMessage}
          </div>
        )}
      </section>

      {/* Hướng dẫn cài trên Mobile & PC */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-sky-600" />
          <h2 className="text-base font-bold text-slate-900">Cài đặt như App trên Điện thoại & PC (PWA)</h2>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="font-bold text-slate-900">Trên điện thoại (Android / iOS)</p>
            <p className="mt-1 leading-relaxed">
              Mở app bằng Chrome (Android) hoặc Safari (iOS) → chọn menu Chia sẻ / 3 chấm → bấm{' '}
              <strong>"Thêm vào màn hình chính"</strong> để dùng toàn màn hình như ứng dụng thật.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="font-bold text-slate-900">Trên máy tính (Windows / macOS)</p>
            <p className="mt-1 leading-relaxed">
              Trên thanh địa chỉ Chrome hoặc Edge, bấm biểu tượng <strong>Cài đặt (Install App)</strong> để mở thành cửa sổ riêng biệt trên Desktop.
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
    </div>
  );
}
