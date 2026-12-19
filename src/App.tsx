import { BookMarked, GraduationCap, Layers, PenTool, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DecksView } from './modules/decks/DecksView';
import { HanziWriterModal } from './modules/hanzi-writer/HanziWriterModal';
import { WritingLabView } from './modules/hanzi-writer/WritingLabView';
import { LibraryView } from './modules/library/LibraryView';
import { QuizView } from './modules/quiz/QuizView';
import { SettingsView } from './modules/settings/SettingsView';
import { vocabRepository } from './services/storage/indexedDbRepository';

type NavTab = 'library' | 'decks' | 'quiz' | 'writing' | 'settings';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof BookMarked;
}> = [
  { id: 'library', label: 'Kho từ vựng', mobileLabel: 'Kho từ', icon: BookMarked },
  { id: 'decks', label: 'Bộ từ', mobileLabel: 'Bộ từ', icon: Layers },
  { id: 'quiz', label: 'Trắc nghiệm', mobileLabel: 'Trắc nghiệm', icon: GraduationCap },
  { id: 'writing', label: 'Tập viết', mobileLabel: 'Tập viết', icon: PenTool },
  { id: 'settings', label: 'Cài đặt', mobileLabel: 'Cài đặt', icon: Settings },
];

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('decks');
  const [quizTargetDeckId, setQuizTargetDeckId] = useState<string | null>(null);
  const [inspectWord, setInspectWord] = useState<{
    hanzi: string;
    pinyin?: string;
    meaning?: string;
  } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    vocabRepository
      .ensureSeeded()
      .catch(() => {
        // Không chặn app nếu seed thất bại
      })
      .finally(() => setReady(true));
  }, []);

  const handleStartQuizForDeck = (deckId: string) => {
    setQuizTargetDeckId(deckId);
    setActiveTab('quiz');
  };

  return (
    <div className="min-h-screen bg-[#f3f7fb] text-slate-900">
      {/* Sidebar dành cho PC / Tablet (md+) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white md:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-sm">
            <span className="font-hanzi text-xl font-bold">汉</span>
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight text-slate-900">TN HanziQuiz</p>
            <p className="text-[11px] font-medium text-slate-400">Học từ vựng & Viết chữ Hán</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3 text-xs text-slate-600">
            <p className="font-semibold text-sky-900">Lưu cục bộ (Local-First)</p>
            <p className="mt-0.5 leading-relaxed text-slate-500">
              Không cần server ngoài. Chuyển dữ liệu PC ↔ Điện thoại bằng file JSON.
            </p>
          </div>
        </div>
      </aside>

      {/* Top Header gọn cho Mobile (< md) */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-xs">
            <span className="font-hanzi text-base font-bold">汉</span>
          </div>
          <span className="text-base font-extrabold tracking-tight text-slate-900">
            TN HanziQuiz
          </span>
        </div>
        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
          v1.1
        </span>
      </header>

      {/* Nội dung chính */}
      <main className="pb-24 md:pb-12 md:pl-64">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
          {!ready ? (
            <div className="py-20 text-center text-sm text-slate-400">
              Đang khởi tạo dữ liệu ứng dụng...
            </div>
          ) : (
            <>
              {activeTab === 'library' && (
                <LibraryView onInspectHanzi={(word) => setInspectWord(word)} />
              )}
              {activeTab === 'decks' && (
                <DecksView
                  onStartQuizForDeck={handleStartQuizForDeck}
                  onInspectHanzi={(word) => setInspectWord(word)}
                />
              )}
              {activeTab === 'quiz' && (
                <QuizView
                  initialDeckId={quizTargetDeckId}
                  onClearInitialDeck={() => setQuizTargetDeckId(null)}
                  onInspectHanzi={(word) => setInspectWord(word)}
                />
              )}
              {activeTab === 'writing' && <WritingLabView />}
              {activeTab === 'settings' && <SettingsView />}
            </>
          )}
        </div>
      </main>

      {/* Bottom Navigation cố định cho Mobile (< md) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-1.5 pt-1.5 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  active ? 'text-sky-600' : 'text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal xem nét chữ & tập viết dùng chung cho toàn ứng dụng */}
      <HanziWriterModal word={inspectWord} onClose={() => setInspectWord(null)} />
    </div>
  );
}

export default App;
