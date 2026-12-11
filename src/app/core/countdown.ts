export interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Verbleibende Zeit bis `target`; nie negativ. */
export function timeLeft(target: Date | number, now: Date | number = Date.now()): TimeLeft {
  const distance = Math.max(0, +target - +now);
  return {
    days: Math.floor(distance / 86_400_000),
    hours: Math.floor((distance / 3_600_000) % 24),
    minutes: Math.floor((distance / 60_000) % 60),
    seconds: Math.floor((distance / 1000) % 60),
  };
}

export function pad(value: number): string {
  return value.toString().padStart(2, '0');
}
