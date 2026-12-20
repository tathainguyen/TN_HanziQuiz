import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { useEffect, useState } from 'react';
import type { IAudioProvider } from '../../core/interfaces/repositories';
import { db } from '../storage/db';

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

/**
 * Tải MP3 giọng tiếng Trung chuẩn (zh-CN) trên Android thông qua CapacitorHttp
 * (cùng 100% nguồn Google TTS + dự phòng Youdao TTS như bản Windows PC Electron).
 */
async function fetchAndroidMp3DataUrl(text: string): Promise<string | null> {
  const encoded = encodeURIComponent(text);
  const endpoints = [
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encoded}`,
    `https://dict.youdao.com/dictvoice?audio=${encoded}&le=zh`,
  ];

  for (const url of endpoints) {
    try {
      const response = await CapacitorHttp.get({
        url,
        responseType: 'blob',
        connectTimeout: 6000,
        readTimeout: 6000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
          Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.8',
        },
      });

      if (response.status >= 200 && response.status < 300 && typeof response.data === 'string') {
        const headers = response.headers ?? {};
        const contentTypeEntry = Object.entries(headers).find(
          ([k]) => k.toLowerCase() === 'content-type',
        );
        const contentType = String(contentTypeEntry?.[1] ?? '').toLowerCase();
        if (contentType && !contentType.includes('audio') && !contentType.includes('octet-stream')) {
          continue;
        }
        const cleanBase64 = response.data.replace(/\s+/g, '');
        if (cleanBase64.length > 500) {
          return `data:audio/mpeg;base64,${cleanBase64}`;
        }
      }
    } catch {
      // Thử nguồn tiếp theo
    }
  }

  return null;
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

  /**
   * Có hỗ trợ lưu âm thanh MP3 offline đồng bộ (PC Electron & Android APK).
   */
  supportsOfflinePrefetch(): boolean {
    return this.isNativeMobile() || this.hasElectronTTS();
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

  /**
   * Lấy dataUrl MP3 (ưu tiên RAM -> IndexedDB/Disk cache -> tải mạng và lưu cache).
   * Dùng chung nguồn Google TTS + Youdao TTS trên cả PC (.exe) lẫn Android (.apk).
   */
  async ensureCachedAudio(rawText: string): Promise<string | null> {
    const text = rawText.trim().slice(0, 120);
    if (!text) return null;

    const mem = this.memoryCache.get(text);
    if (mem) return mem;

    // 1. Electron PC: main process tự quản lý cache đĩa userData/tts-cache
    if (this.hasElectronTTS() && window.electronTTS) {
      const dataUrl = await window.electronTTS.fetchChineseAudio(text);
      if (dataUrl) {
        this.memoryCache.set(text, dataUrl);
        return dataUrl;
      }
      return null;
    }

    // 2. Android APK: kiểm tra cache IndexedDB trước -> chưa có thì tải qua CapacitorHttp và lưu vào IndexedDB
    if (this.isNativeMobile()) {
      try {
        const cached = await db.audioCache.get(text);
        if (cached?.dataUrl) {
          this.memoryCache.set(text, cached.dataUrl);
          return cached.dataUrl;
        }
      } catch {
        // bỏ qua lỗi đọc cache
      }

      const fetched = await fetchAndroidMp3DataUrl(text);
      if (fetched) {
        this.memoryCache.set(text, fetched);
        try {
          await db.audioCache.put({
            key: text,
            dataUrl: fetched,
            updatedAt: Date.now(),
          });
        } catch {
          // bỏ qua lỗi ghi cache, vẫn trả audio để phát ngay
        }
        return fetched;
      }
    }

    return null;
  }

  /**
   * Tải trước âm thanh MP3 offline cho một danh sách từ / chữ đơn / câu ví dụ (dùng cho nút "Tải âm thanh offline" của Bộ từ).
   */
  async prefetchAudioBatch(
    rawTexts: string[],
    onProgress?: (done: number, total: number) => void,
  ): Promise<{ cached: number; failed: number; total: number }> {
    const uniqueTexts = Array.from(
      new Set(rawTexts.map((t) => t.trim().slice(0, 120)).filter(Boolean)),
    );
    const total = uniqueTexts.length;
    let done = 0;
    let cached = 0;
    let failed = 0;

    onProgress?.(0, total);

    // Tải lần lượt theo nhóm nhỏ 3 luồng để nhanh mà không bị chặn rate-limit
    const CONCURRENCY = 3;
    let cursor = 0;

    const worker = async () => {
      while (cursor < uniqueTexts.length) {
        const idx = cursor++;
        const text = uniqueTexts[idx];
        try {
          const res = await this.ensureCachedAudio(text);
          if (res) cached += 1;
          else failed += 1;
        } catch {
          failed += 1;
        } finally {
          done += 1;
          onProgress?.(done, total);
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, () => worker()));
    return { cached, failed, total };
  }

  speak(text: string, rate?: number): void {
    const cleaned = text.trim();
    if (!cleaned) return;
    const targetRate = rate ?? this.currentRate;
    const myToken = ++this.speakToken;

    this.stopAudioElement();

    // 1. Trên PC Electron VÀ Android APK: dùng chung động cơ MP3 chuẩn zh-CN + cache cục bộ
    //    -> Giọng đọc trên PC và Điện thoại GIỐNG HỆT NHAU 100%!
    if (this.hasElectronTTS() || this.isNativeMobile()) {
      void this.speakMp3WithFallback(cleaned, targetRate, myToken);
      return;
    }

    // 2. Trên trình duyệt Web (Chrome/Edge/Safari)
    this.speakWeb(cleaned, targetRate);
  }

  private async speakMp3WithFallback(text: string, rate: number, token: number): Promise<void> {
    try {
      const dataUrl = await this.ensureCachedAudio(text);
      if (this.speakToken !== token) return;

      if (dataUrl) {
        const audio = new Audio(dataUrl);
        audio.playbackRate = Math.min(2.0, Math.max(0.4, rate));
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
      // Mất mạng với từ chưa từng cache -> rơi về giọng đọc hệ thống dự phòng
    }

    if (this.speakToken !== token) return;

    if (this.isNativeMobile()) {
      void TextToSpeech.stop()
        .catch(() => {})
        .finally(() => {
          if (this.speakToken !== token) return;
          void TextToSpeech.speak({
            text,
            lang: 'zh-CN',
            rate,
            pitch: 1.0,
            volume: 1.0,
            category: 'ambient',
          }).catch(() => {
            this.speakWeb(text, rate);
          });
        });
      return;
    }

    this.speakWeb(text, rate);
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

export const audioProvider = new HybridAudioProvider();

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
