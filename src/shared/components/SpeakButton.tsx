import { Volume2 } from 'lucide-react';
import { audioProvider } from '../../services/audio/webSpeechAudio';

interface SpeakButtonProps {
  text: string;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
}

export function SpeakButton({ text, size = 'sm', label, className = '' }: SpeakButtonProps) {
  if (!audioProvider.isSupported()) return null;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        audioProvider.speak(text);
      }}
      title="Nghe phát âm tiếng Trung"
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 active:scale-95 ${
        size === 'sm' ? 'h-8 px-2 text-xs' : 'h-10 px-3 text-sm font-medium'
      } ${className}`}
    >
      <Volume2 className="h-4 w-4" />
      {label && <span>{label}</span>}
    </button>
  );
}
