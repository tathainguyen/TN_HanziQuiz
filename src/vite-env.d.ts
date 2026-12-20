/// <reference types="vite/client" />

interface ElectronTTSBridge {
  fetchChineseAudio: (text: string) => Promise<string | null>;
}

interface ElectronExampleResult {
  example: string;
  exampleMeaning?: string;
}

interface ElectronAppBridge {
  readStrokeBucket: (bucketIndex: number) => Promise<Record<string, unknown> | null>;
  readHskDictionary: () => Promise<unknown | null>;
  translateZhToVi: (text: string) => Promise<string | null>;
  fetchTatoebaExample: (hanzi: string) => Promise<ElectronExampleResult | null>;
}

declare global {
  interface Window {
    electronTTS?: ElectronTTSBridge;
    electronApp?: ElectronAppBridge;
  }
}

export {};
