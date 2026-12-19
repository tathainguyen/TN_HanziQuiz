import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { useEffect, useState } from 'react';
import type { IAudioProvider } from '../../core/interfaces/repositories';

const SPEECH_RATE_STORAGE_KEY = 'tn_hanziquiz_speech_rate';
const DEFAULT_SPEECH_RATE = 0.9;

export const SPEECH_RATE_PRESETS = [
  { value: 0.5, label: '0.5x', title: 'Rất chậm (nghe rõ thanh điệu)' },
  { value: 0.75, label: '0.75x', title: 'Chậm' },
  { value: 0.9, label: '0.9x', title: 'Chuẩn' },
  { value: 1.15, label: '1.15x', title: 'Hơi nhanh' },
  { value: 1.4, label: '1.4x', title: 'Nhanh (giao tiếp)' },
] as const;

function loadSavedRate(): number {
  if (typeof window === 'undefined') return DEFAULT_SPEECH_RATE;
  try {
    const raw = window.localStorage.getItem(SPEECH_RATE_STORAGE_KEY);
    if (!raw) return DEFAULT_SPEECH_RATE;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0.4 && parsed <= 1.8) {
      return Number(parsed.toFixed(2));
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SPEECH_RATE;
}

class HybridAudioProvider implements IAudioProvider {
  private currentRate: number = loadSavedRate();
  private listeners = new Set<(rate: number) => void>();
  private currentAudio: HTMLAudioElement | null = null;
  private memoryCache = new Map<string, string>();
  private speakToken = 0;

  private isNativeMobile(): boolean {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  }

  private hasElectronTTS(): boolean {
    return typeof window !== 'undefined' && typeof window.electronTTS?.fetchChineseAudio === 'function';
  }

  isSupported(): boolean {
    if (this.isNativeMobile() || this.hasElectronTTS()) return true;
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  getRate(): number {
    return this.currentRate;
  }

  setRate(rate: number): void {
    const clamped = Math.min(1.8, Math.max(0.4, Number(rate.toFixed(2))));
    this.currentRate = clamped;
    try {
      window.localStorage.setItem(SPEECH_RATE_STORAGE_KEY, String(clamped));
    } catch {
      // ignore storage errors
    }
    this.listeners.forEach((cb) => cb(clamped));
  }

  subscribe(listener: (rate: number) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  speak(text: string, rate?: number): void {
    const cleaned = text.trim();
    if (!cleaned) return;
    const targetRate = rate ?? this.currentRate;
    const myToken = ++this.speakToken;

    this.stopAudioElement();

    // 1. Trên Android APK: giữ nguyên Native Android TTS
    if (this.isNativeMobile()) {
      void TextToSpeech.stop()
        .catch(() => {})
        .finally(() => {
          if (this.speakToken !== myToken) return;
          void TextToSpeech.speak({
            text: cleaned,
            lang: 'zh-CN',
            rate: targetRate,
            pitch: 1.0,
            volume: 1.0,
            category: 'ambient',
          }).catch(() => {
            this.speakWeb(cleaned, targetRate);
          });
        });
      return;
    }

    // 2. Trên Windows PC Electron: dùng Electron IPC tải âm thanh zh-CN + cache MP3 cục bộ
    //    (khắc phục triệt để lỗi Windows không cài sẵn gói giọng tiếng Trung)
    if (this.hasElectronTTS()) {
      void this.speakElectron(cleaned, targetRate, myToken);
      return;
    }

    // 3. Trên trình duyệt Web (Chrome/Edge/Safari)
    this.speakWeb(cleaned, targetRate);
  }

  private async speakElectron(text: string, rate: number, token: number): Promise<void> {
    try {
      let dataUrl = this.memoryCache.get(text) ?? null;
      if (!dataUrl && window.electronTTS) {
        dataUrl = await window.electronTTS.fetchChineseAudio(text);
        if (dataUrl) {
          this.memoryCache.set(text, dataUrl);
        }
      }

      if (this.speakToken !== token) return;

      if (dataUrl) {
        const audio = new Audio(dataUrl);
        audio.playbackRate = Math.min(2.0, Math.max(0.4, rate));
        // Giữ nguyên cao độ để 4 thanh điệu tiếng Trung không bị biến giọng khi chỉnh chậm/nhanh
        const audioWithPitch = audio as HTMLAudioElement & {
          preservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
        };
        if ('preservesPitch' in audioWithPitch) audioWithPitch.preservesPitch = true;
        if ('webkitPreservesPitch' in audioWithPitch) audioWithPitch.webkitPreservesPitch = true;

        this.currentAudio = audio;
        await audio.play();
        return;
      }
    } catch {
      // Fallback sang Web Speech nếu offline và chưa cache
    }

    if (this.speakToken === token) {
      this.speakWeb(text, rate);
    }
  }

  private speakWeb(text: string, rate: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = rate;

      const voices = window.speechSynthesis.getVoices();
      const zhVoice =
        voices.find((v) => v.lang.toLowerCase() === 'zh-cn') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
      if (zhVoice) {
        utterance.voice = zhVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Bỏ qua nếu trình duyệt chặn autoplay audio
    }
  }

  private stopAudioElement(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
  }

  stop(): void {
    this.speakToken += 1;
    this.stopAudioElement();
    if (this.isNativeMobile()) {
      void TextToSpeech.stop().catch(() => {});
      return;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioProvider: IAudioProvider = new HybridAudioProvider();

export function useSpeechRate(): [number, (rate: number) => void] {
  const [rate, setRateState] = useState<number>(() => audioProvider.getRate());

  useEffect(() => {
    return audioProvider.subscribe((next) => setRateState(next));
  }, []);

  const updateRate = (next: number) => {
    audioProvider.setRate(next);
  };

  return [rate, updateRate];
}
