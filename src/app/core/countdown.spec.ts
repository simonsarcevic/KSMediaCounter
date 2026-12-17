import { pad, timeLeft } from './countdown';

describe('timeLeft', () => {
  const target = new Date('2027-01-01T00:00:00Z');

  it('zerlegt die Restzeit in Tage, Stunden, Minuten und Sekunden', () => {
    const now = new Date('2026-12-30T21:58:55Z'); // 1 Tag 2 h 1 min 5 s vorher
    expect(timeLeft(target, now)).toEqual({ days: 1, hours: 2, minutes: 1, seconds: 5 });
  });

  it('wird nie negativ, wenn das Ziel erreicht ist', () => {
    const after = new Date('2027-02-01T00:00:00Z');
    expect(timeLeft(target, after)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});

describe('pad', () => {
  it('füllt einstellige Zahlen mit einer führenden Null auf', () => {
    expect(pad(7)).toBe('07');
    expect(pad(23)).toBe('23');
    expect(pad(100)).toBe('100');
  });
});
