/// <reference types="vite/client" />

interface ElectronTTSBridge {
  fetchChineseAudio: (text: string) => Promise<string | null>;
}

declare global {
  interface Window {
    electronTTS?: ElectronTTSBridge;
  }
}

export {};
