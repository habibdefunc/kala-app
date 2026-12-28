import type { ComponentType } from 'react';
import { BatteryLow, CloudRain, Flame, Meh, Smile } from 'lucide-react';
import type { MoodType } from '@/features/types/note.types';

export interface MoodOption {
  value: MoodType;
  label: string;
  colorVar: string;
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { value: 'happy', label: 'Senang', colorVar: 'var(--kala-mood-happy)', Icon: Smile },
  { value: 'neutral', label: 'Biasa', colorVar: 'var(--kala-mood-neutral)', Icon: Meh },
  { value: 'tired', label: 'Capek', colorVar: 'var(--kala-mood-tired)', Icon: BatteryLow },
  { value: 'stressed', label: 'Stres', colorVar: 'var(--kala-mood-stressed)', Icon: Flame },
  { value: 'sad', label: 'Sedih', colorVar: 'var(--kala-mood-sad)', Icon: CloudRain },
];

export function getMoodMeta(mood: MoodType | null): MoodOption | null {
  if (!mood) return null;
  return MOOD_OPTIONS.find((item) => item.value === mood) ?? null;
}
