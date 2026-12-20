/// <reference types="vite/client" />

interface ElectronTTSBridge {
  fetchChineseAudio: (text: string) => Promise<string | null>;
}

interface ElectronAppBridge {
  readStrokeBucket: (bucketIndex: number) => Promise<Record<string, unknown> | null>;
  translateZhToVi: (text: string) => Promise<string | null>;
}

declare global {
  interface Window {
    electronTTS?: ElectronTTSBridge;
    electronApp?: ElectronAppBridge;
  }
}

export {};
