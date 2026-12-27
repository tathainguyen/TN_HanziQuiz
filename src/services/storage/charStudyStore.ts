import { useEffect, useState } from 'react';

export interface RadicalProgressEntry {
  mastered: boolean;
  correct: number;
  wrong: number;
  updatedAt: number;
}

const CHAR_MNEMONICS_KEY = 'tn_hanziquiz_char_mnemonics_v1';
const RADICAL_PROGRESS_KEY = 'tn_hanziquiz_radical_progress_v1';

const mnemonicListeners = new Set<() => void>();
const radicalListeners = new Set<() => void>();

function readJsonRecord<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, T>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function writeJsonRecord<T>(key: string, data: Record<string, T>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

// ==================== MẸO LIÊN TƯỞNG CÁ NHÂN THEO TỪNG CHỮ HÁN ĐƠN ====================

export function getAllCharMnemonics(): Record<string, string> {
  return readJsonRecord<string>(CHAR_MNEMONICS_KEY);
}

export function getCharMnemonic(char: string): string {
  return getAllCharMnemonics()[char] ?? '';
}

export function saveCharMnemonic(char: string, text: string): void {
  const key = char.trim();
  if (!key) return;
  const all = getAllCharMnemonics();
  const cleaned = text.trim();
  if (cleaned) {
    all[key] = cleaned;
  } else {
    delete all[key];
  }
  writeJsonRecord(CHAR_MNEMONICS_KEY, all);
  mnemonicListeners.forEach((cb) => cb());
}

export function mergeImportedCharMnemonics(
  incoming: Record<string, string> | undefined,
  mode: 'merge' | 'replace',
): void {
  if (!incoming || typeof incoming !== 'object') return;
  const base = mode === 'replace' ? {} : getAllCharMnemonics();
  for (const [ch, text] of Object.entries(incoming)) {
    if (typeof text === 'string' && text.trim()) {
      base[ch] = text.trim();
    }
  }
  writeJsonRecord(CHAR_MNEMONICS_KEY, base);
  mnemonicListeners.forEach((cb) => cb());
}

export function useCharMnemonic(char: string): [string, (next: string) => void] {
  const [value, setValue] = useState<string>(() => getCharMnemonic(char));

  useEffect(() => {
    setValue(getCharMnemonic(char));
    const sync = () => setValue(getCharMnemonic(char));
    mnemonicListeners.add(sync);
    return () => {
      mnemonicListeners.delete(sync);
    };
  }, [char]);

  const update = (next: string) => {
    saveCharMnemonic(char, next);
  };

  return [value, update];
}

// ==================== TIẾN ĐỘ HỌC 60 BỘ THỦ CỐT LÕI HSK 1–3 ====================

export function getAllRadicalProgress(): Record<string, RadicalProgressEntry> {
  return readJsonRecord<RadicalProgressEntry>(RADICAL_PROGRESS_KEY);
}

export function toggleRadicalMastered(radicalId: string): boolean {
  const all = getAllRadicalProgress();
  const current = all[radicalId] ?? { mastered: false, correct: 0, wrong: 0, updatedAt: Date.now() };
  const nextMastered = !current.mastered;
  all[radicalId] = {
    ...current,
    mastered: nextMastered,
    updatedAt: Date.now(),
  };
  writeJsonRecord(RADICAL_PROGRESS_KEY, all);
  radicalListeners.forEach((cb) => cb());
  return nextMastered;
}

export function recordRadicalReview(radicalId: string, isCorrect: boolean): void {
  const all = getAllRadicalProgress();
  const current = all[radicalId] ?? { mastered: false, correct: 0, wrong: 0, updatedAt: Date.now() };
  const nextCorrect = current.correct + (isCorrect ? 1 : 0);
  const nextWrong = current.wrong + (isCorrect ? 0 : 1);
  all[radicalId] = {
    mastered: isCorrect ? true : false,
    correct: nextCorrect,
    wrong: nextWrong,
    updatedAt: Date.now(),
  };
  writeJsonRecord(RADICAL_PROGRESS_KEY, all);
  radicalListeners.forEach((cb) => cb());
}

export function mergeImportedRadicalProgress(
  incoming: Record<string, RadicalProgressEntry> | undefined,
  mode: 'merge' | 'replace',
): void {
  if (!incoming || typeof incoming !== 'object') return;
  const base = mode === 'replace' ? {} : getAllRadicalProgress();
  for (const [id, entry] of Object.entries(incoming)) {
    if (entry && typeof entry === 'object') {
      base[id] = {
        mastered: Boolean(entry.mastered),
        correct: Number(entry.correct) || 0,
        wrong: Number(entry.wrong) || 0,
        updatedAt: Number(entry.updatedAt) || Date.now(),
      };
    }
  }
  writeJsonRecord(RADICAL_PROGRESS_KEY, base);
  radicalListeners.forEach((cb) => cb());
}

export function useRadicalProgress(): Record<string, RadicalProgressEntry> {
  const [progress, setProgress] = useState<Record<string, RadicalProgressEntry>>(() =>
    getAllRadicalProgress(),
  );

  useEffect(() => {
    const sync = () => setProgress(getAllRadicalProgress());
    radicalListeners.add(sync);
    return () => {
      radicalListeners.delete(sync);
    };
  }, []);

  return progress;
}
