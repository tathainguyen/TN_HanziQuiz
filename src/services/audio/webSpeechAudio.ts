import type { IAudioProvider } from '../../core/interfaces/repositories';

class WebSpeechAudioProvider implements IAudioProvider {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  speak(text: string, rate = 0.9): void {
    if (!this.isSupported() || !text.trim()) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.trim());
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

  stop(): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.cancel();
  }
}

export const audioProvider: IAudioProvider = new WebSpeechAudioProvider();
