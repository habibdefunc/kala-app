export interface StreakIconStyle {
  tier: 'none' | 'bright-red' | 'dark-red' | 'blazing-red' | 'purple';
  color: string;
  fill: string;
}

export function getStreakTierStyle(streak: number): StreakIconStyle {
  if (streak >= 101) {
    return {
      tier: 'purple',
      color: '#5b21b6',
      fill: '#7c3aed',
    };
  }

  if (streak >= 51) {
    return {
      tier: 'blazing-red',
      color: '#7f1d1d',
      fill: '#ef4444',
    };
  }

  if (streak >= 11) {
    return {
      tier: 'dark-red',
      color: '#7f1d1d',
      fill: '#991b1b',
    };
  }

  if (streak >= 1) {
    return {
      tier: 'bright-red',
      color: '#dc2626',
      fill: '#ff3b30',
    };
  }

  return {
    tier: 'none',
    color: 'currentColor',
    fill: 'none',
  };
}
