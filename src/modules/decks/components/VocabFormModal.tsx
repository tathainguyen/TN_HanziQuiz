import { BookMarked, ChevronDown, Loader2, Sparkles } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  PART_OF_SPEECH_OPTIONS,
  getVocabDeckIds,
  type CreateVocabInput,
  type Deck,
  type VocabItem,
} from '../../../core/models/vocab';
import {
  autoGeneratePinyin,
  convertNumberedPinyin,
  extractHanziChars,
} from '../../../core/utils/chinese';
import {
  autoFillVocabFields,
  fetchOnlineExampleSentence,
  searchDictionarySuggestions,
  type DictionaryMatch,
} from '../../../services/dictionary/autoFillService';
import { db } from '../../../services/storage/db';
import { Modal } from '../../../shared/components/Modal';

interface VocabFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Nếu truyền deckId -> mặc định gắn từ mới vào bộ này. Nếu bỏ trống -> lưu vào Kho từ vựng (cho phép chọn bộ tùy chọn). */
  deckId?: string;
  availableDecks?: Deck[];
  editingItem?: VocabItem | null;
  onSubmit: (input: CreateVocabInput) => Promise<void>;
}

export function VocabFormModal({
  open,
  onClose,
  deckId,
  availableDecks,
  editingItem,
  onSubmit,
}: VocabFormModalProps) {
  const [hanzi, setHanzi] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [meaning, setMeaning] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('');
  const [sinoVietnamese, setSinoVietnamese] = useState('');
  const [example, setExample] = useState('');
  const [exampleMeaning, setExampleMeaning] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [posMenuOpen, setPosMenuOpen] = useState(false);
  const [autoFilling, setAutoFilling] = useState(false);
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);
  const suggestBoxRef = useRef<HTMLDivElement | null>(null);
  const posBoxRef = useRef<HTMLDivElement | null>(null);
  const fetchTokenRef = useRef(0);

  const existingVocabs = useLiveQuery(async () => {
    if (!open) return [];
    const list = await db.vocabs.toArray();
    return list.filter((v) => !v.deletedAt);
  }, [open]);

  useEffect(() => {
    if (open) {
      fetchTokenRef.current += 1;
      setHanzi(editingItem?.hanzi ?? '');
      setPinyin(editingItem?.pinyin ?? '');
      setMeaning(editingItem?.meaning ?? '');
      setPartOfSpeech(editingItem?.meta.partOfSpeech ?? '');
      setSinoVietnamese(editingItem?.meta.sinoVietnamese ?? '');
      setExample(editingItem?.meta.example ?? '');
      setExampleMeaning(editingItem?.meta.exampleMeaning ?? '');
      setNotes(editingItem?.meta.notes ?? '');
      setSuggestOpen(false);
      setPosMenuOpen(false);
      setAutoFilling(false);
      setAutoFillNotice(null);
      if (editingItem) {
        setSelectedDeckIds(getVocabDeckIds(editingItem));
      } else {
        setSelectedDeckIds(deckId ? [deckId] : []);
      }
    }
  }, [open, editingItem, deckId]);

  useEffect(() => {
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (suggestBoxRef.current && !suggestBoxRef.current.contains(target)) {
        setSuggestOpen(false);
      }
      if (posBoxRef.current && !posBoxRef.current.contains(target)) {
        setPosMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocPointerDown);
    return () => document.removeEventListener('pointerdown', onDocPointerDown);
  }, []);

  const suggestions = useMemo(() => {
    if (!hanzi.trim()) return [];
    return searchDictionarySuggestions(hanzi, existingVocabs ?? [], 10);
  }, [hanzi, existingVocabs]);

  const handleSelectSuggestion = (item: DictionaryMatch) => {
    const myToken = ++fetchTokenRef.current;
    setHanzi(item.hanzi);
    setPinyin(item.pinyin || autoGeneratePinyin(item.hanzi));
    setMeaning(item.meaning);
    setPartOfSpeech(item.partOfSpeech ?? '');
    setSinoVietnamese(item.sinoVietnamese ?? '');
    setExample(item.example ?? '');
    setExampleMeaning(item.exampleMeaning ?? '');
    setSuggestOpen(false);

    if (item.example && item.exampleMeaning) {
      setAutoFillNotice('Đã điền đầy đủ Chữ Hán, Pinyin, Loại từ, Nghĩa và Câu ví dụ!');
      return;
    }

    // Nếu là từ trong HSK 3.0 chưa có sẵn ví dụ offline -> tự tìm thêm câu ví dụ + dịch tiếng Việt khi có mạng
    setAutoFillNotice('Đã điền Chữ Hán, Pinyin, Loại từ & Nghĩa (đang tìm thêm câu ví dụ online...)');
    void fetchOnlineExampleSentence(item.hanzi).then((res) => {
      if (fetchTokenRef.current !== myToken) return;
      if (res?.example) {
        setExample((prev) => (prev.trim() ? prev : res.example));
        if (res.exampleMeaning) {
          setExampleMeaning((prev) => (prev.trim() ? prev : res.exampleMeaning!));
          setAutoFillNotice('Đã điền đầy đủ Chữ Hán, Pinyin, Loại từ, Nghĩa và Câu ví dụ!');
        } else {
          setAutoFillNotice(
            'Đã điền câu ví dụ, chưa dịch được nghĩa ví dụ (kiểm tra mạng rồi bấm "Tự điền tất cả" lần nữa hoặc nhập tay).',
          );
        }
      } else {
        setAutoFillNotice('Đã điền Chữ Hán, Pinyin, Loại từ và Nghĩa từ bộ HSK 3.0.');
      }
    });
  };

  const handleHanziChange = (val: string) => {
    fetchTokenRef.current += 1;
    setHanzi(val);
    setSuggestOpen(true);
    setAutoFillNotice(null);
    if (!editingItem && !pinyin.trim() && extractHanziChars(val).length > 0) {
      const auto = autoGeneratePinyin(val);
      if (auto) setPinyin(auto);
    }
  };

  const handleFullAutoFill = async () => {
    const trimmed = hanzi.trim();
    if (!trimmed) return;

    // Nếu người dùng gõ Pinyin hoặc Nghĩa tiếng Việt vào ô Chữ Hán -> lấy ngay gợi ý khớp nhất!
    if (extractHanziChars(trimmed).length === 0 && suggestions.length > 0) {
      handleSelectSuggestion(suggestions[0]);
      return;
    }

    const myToken = ++fetchTokenRef.current;
    setAutoFilling(true);
    setAutoFillNotice(null);
    setSuggestOpen(false);
    try {
      const res = await autoFillVocabFields(trimmed, existingVocabs ?? [], {
        fetchExampleOnline: true,
        existingExample: example,
        existingExampleMeaning: exampleMeaning,
      });
      if (fetchTokenRef.current !== myToken) return;

      if (res.pinyin) setPinyin(res.pinyin);
      if (res.meaning && !meaning.trim()) setMeaning(res.meaning);
      else if (res.meaning) setMeaning(res.meaning);
      if (res.partOfSpeech) setPartOfSpeech(res.partOfSpeech);
      if (res.sinoVietnamese) setSinoVietnamese(res.sinoVietnamese);
      if (res.example) setExample(res.example);
      if (res.exampleMeaning) setExampleMeaning(res.exampleMeaning);

      if (res.example && res.exampleMeaning) {
        setAutoFillNotice(
          res.fetchedOnlineExample
            ? 'Đã tự điền đầy đủ Pinyin, Nghĩa, Câu ví dụ và Nghĩa ví dụ!'
            : 'Đã tự điền đầy đủ Pinyin, Nghĩa và Câu ví dụ!',
        );
      } else if (res.example && !res.exampleMeaning) {
        setAutoFillNotice(
          'Đã điền câu ví dụ nhưng tạm chưa dịch được nghĩa ví dụ — bạn có thể bấm "Tự điền tất cả" lần nữa hoặc tự nhập.',
        );
      } else if (res.source === 'dict' || res.source === 'library') {
        setAutoFillNotice('Đã tự điền Pinyin, Loại từ và Nghĩa từ bộ HSK 3.0 (có thể tự nhập thêm ví dụ).');
      } else if (res.source === 'online') {
        setAutoFillNotice('Đã tự điền Pinyin và dịch Nghĩa tiếng Việt (từ ngoài HSK 1–4).');
      } else {
        setAutoFillNotice(
          'Đã tự điền Pinyin (chưa có nghĩa trong từ điển — kiểm tra mạng hoặc nhập tay).',
        );
      }
    } finally {
      if (fetchTokenRef.current === myToken) {
        setAutoFilling(false);
      }
    }
  };

  const handlePinyinChange = (val: string) => {
    setPinyin(convertNumberedPinyin(val));
  };

  const toggleDeck = (id: string) => {
    setSelectedDeckIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!hanzi.trim() || !meaning.trim()) return;
    setSaving(true);
    try {
      const finalDeckIds =
        availableDecks && availableDecks.length > 0
          ? selectedDeckIds
          : editingItem
            ? getVocabDeckIds(editingItem)
            : deckId
              ? [deckId]
              : [];

      await onSubmit({
        deckId: finalDeckIds[0] ?? '',
        deckIds: finalDeckIds,
        hanzi: hanzi.trim(),
        pinyin: (pinyin.trim() || autoGeneratePinyin(hanzi)).trim(),
        meaning: meaning.trim(),
        partOfSpeech: partOfSpeech.trim() || undefined,
        sinoVietnamese: sinoVietnamese.trim() || undefined,
        example: example.trim() || undefined,
        examplePinyin: example.trim() ? autoGeneratePinyin(example) || undefined : undefined,
        exampleMeaning: exampleMeaning.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingItem ? 'Sửa từ vựng' : 'Thêm từ vựng mới'}
      subtitle="Gợi ý chuẩn HSK 3.0 Cấp 1–4 (3.189 từ): gõ Chữ Hán, Pinyin hoặc Nghĩa Việt — hoặc nhập tay tự do"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Hàng 1: Chữ Hán & Pinyin — chiều cao tiêu đề và ô nhập đồng bộ tuyệt đối trên cả PC & Mobile */}
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <div ref={suggestBoxRef} className="relative">
            <div className="mb-1.5 flex h-6 items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-700">
                Chữ Hán <span className="text-sky-600">*</span>
              </label>
              <span className="text-[11px] font-medium text-slate-400">Hán / Pinyin / Nghĩa</span>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={hanzi}
              onFocus={() => setSuggestOpen(true)}
              onChange={(e) => handleHanziChange(e.target.value)}
              placeholder="Ví dụ: 学习, xuexi, học tập..."
              className="font-hanzi h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />

            {suggestOpen && suggestions.length > 0 && (
              <div className="absolute inset-x-0 top-full z-40 mt-1 max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                {suggestions.map((item) => (
                  <button
                    key={`${item.source}-${item.hanzi}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-sky-50"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-hanzi text-base font-bold text-slate-900">
                          {item.hanzi}
                        </span>
                        <span className="text-xs font-semibold text-sky-700">{item.pinyin}</span>
                        {item.partOfSpeech && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {item.partOfSpeech}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-600">{item.meaning}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        item.source === 'library'
                          ? 'bg-sky-50 text-sky-700'
                          : item.example
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.source === 'library' ? (
                        <>
                          <BookMarked className="h-2.5 w-2.5" />
                          Kho
                        </>
                      ) : item.hskLevel ? (
                        `HSK ${item.hskLevel}`
                      ) : (
                        <>
                          <Sparkles className="h-2.5 w-2.5" />
                          HSK
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex h-6 items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-700">Pinyin</label>
              <button
                type="button"
                onClick={() => void handleFullAutoFill()}
                disabled={!hanzi.trim() || autoFilling}
                title="Tự động điền Pinyin, Loại từ, Nghĩa tiếng Việt và Câu ví dụ"
                className="inline-flex h-6 items-center gap-1 rounded-lg bg-sky-50 px-2.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 disabled:opacity-40"
              >
                {autoFilling ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {autoFilling ? 'Đang điền...' : 'Tự điền tất cả'}
              </button>
            </div>
            <input
              type="text"
              value={pinyin}
              onChange={(e) => handlePinyinChange(e.target.value)}
              placeholder="Ví dụ: xué xí (hoặc xue2 xi2)"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
          </div>
        </div>

        {autoFillNotice && (
          <div className="rounded-xl border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs font-medium text-sky-800">
            {autoFillNotice}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Nghĩa tiếng Việt <span className="text-sky-600">*</span>
          </label>
          <input
            type="text"
            required
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            placeholder="Ví dụ: học tập"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>

        {availableDecks && availableDecks.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-600">
              Gắn vào bộ từ <span className="text-xs text-slate-400">(không bắt buộc)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableDecks.map((d) => {
                const active = selectedDeckIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDeck(d.id)}
                    className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-sky-500 bg-sky-50 text-sky-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Hàng 3: Loại từ (Danh từ, Động từ, Trợ từ...) & Ghi chú nhớ nhanh */}
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <div ref={posBoxRef} className="relative">
            <label className="mb-1.5 flex h-5 items-center gap-1 text-sm font-medium text-slate-600">
              Loại từ <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={partOfSpeech}
                onFocus={() => setPosMenuOpen(true)}
                onChange={(e) => setPartOfSpeech(e.target.value)}
                placeholder="Danh từ, Động từ, Trợ từ..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-9 pl-3.5 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setPosMenuOpen((v) => !v)}
                aria-label="Chọn nhanh loại từ"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${posMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {posMenuOpen && (
              <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <div className="grid grid-cols-2 gap-1">
                  {PART_OF_SPEECH_OPTIONS.map((opt) => {
                    const active = partOfSpeech.trim() === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setPartOfSpeech(opt);
                          setPosMenuOpen(false);
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                          active
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 flex h-5 items-center gap-1 text-sm font-medium text-slate-600">
              Ghi chú nhớ nhanh <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bộ thủ, mẹo nhớ, ngữ cảnh..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
          </div>
        </div>

        {/* Hàng 4: Câu ví dụ & Nghĩa câu ví dụ */}
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex h-5 items-center gap-1 text-sm font-medium text-slate-600">
              Câu ví dụ (Chữ Hán) <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="Ví dụ: 我喜欢学习中文。"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
            {example.trim() && (
              <p className="mt-1 text-[11px] font-medium text-sky-700">
                Pinyin tự động: {autoGeneratePinyin(example)}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1.5 flex h-5 items-center gap-1 text-sm font-medium text-slate-600">
              Nghĩa câu ví dụ <span className="text-xs text-slate-400">(tùy chọn)</span>
            </label>
            <input
              type="text"
              value={exampleMeaning}
              onChange={(e) => setExampleMeaning(e.target.value)}
              placeholder="Ví dụ: Tôi thích học tiếng Trung."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm outline-none transition focus:border-sky-400 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving || !hanzi.trim() || !meaning.trim()}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Thêm từ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
