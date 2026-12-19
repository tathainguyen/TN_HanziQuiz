import { Volume2 } from 'lucide-react';
import {
  SPEECH_RATE_PRESETS,
  audioProvider,
  useSpeechRate,
} from '../../services/audio/webSpeechAudio';

interface SpeakButtonProps {
  text: string;
  size?: 'sm' | 'md';
  label?: string;
  showRateControl?: boolean;
  className?: string;
}

export function SpeakButton({
  text,
  size = 'sm',
  label,
  showRateControl = false,
  className = '',
}: SpeakButtonProps) {
  const [rate, setRate] = useSpeechRate();

  if (!audioProvider.isSupported()) return null;

  const handleCycleRate = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currentIdx = SPEECH_RATE_PRESETS.findIndex((p) => Math.abs(p.value - rate) < 0.05);
    const nextPreset = SPEECH_RATE_PRESETS[(currentIdx + 1) % SPEECH_RATE_PRESETS.length];
    setRate(nextPreset.value);
    audioProvider.speak(text, nextPreset.value);
  };

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          audioProvider.speak(text, rate);
        }}
        title={`Nghe phát âm tiếng Trung (tốc độ ${rate}x)`}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 active:scale-95 ${
          size === 'sm' ? 'h-8 px-2 text-xs' : 'h-10 px-3 text-sm font-medium'
        }`}
      >
        <Volume2 className="h-4 w-4" />
        {label && <span>{label}</span>}
      </button>

      {showRateControl && (
        <button
          type="button"
          onClick={handleCycleRate}
          title="Bấm để đổi nhanh tốc độ đọc"
          className={`inline-flex items-center justify-center rounded-xl border border-sky-200 bg-sky-50/70 font-semibold text-sky-700 transition hover:bg-sky-100 active:scale-95 ${
            size === 'sm' ? 'h-8 px-2 text-[11px]' : 'h-10 px-2.5 text-xs'
          }`}
        >
          {rate}x
        </button>
      )}
    </div>
  );
}
