/** Zentrale Inhalte, die an mehreren Stellen gebraucht werden. */
export const SITE = {
  name: 'KS Media Consulting',
  defaultTitle: 'Beratung, Social Media & Web | KS Media Consulting',
  defaultDescription:
    'Wir machen Personen zu Marken und Marken persönlich. Start am 10. Januar 2027 – jetzt vormerken und 30 % auf die erste Zusammenarbeit sichern.',
  /** Start der Seite / Ziel des Countdowns (Mitternacht MEZ). */
  launchDate: new Date('2027-01-10T00:00:00+01:00'),
  launchDateLabel: '10. Januar 2027',
  discountPercent: 30,
  year: 2026,
} as const;
