/** Zentrale Inhalte, die an mehreren Stellen gebraucht werden. */
export const SITE = {
  name: 'KS Media Consulting',
  defaultTitle: 'Beratung, Social Media & Web | KS Media Consulting',
  defaultDescription:
    'Wir machen Personen zu Marken und Marken persönlich. Start am 17. Januar 2027 – jetzt vormerken und 20 % auf die erste Zusammenarbeit sichern.',
  /** Start der Seite / Ziel des Countdowns (Mitternacht MEZ). */
  launchDate: new Date('2027-01-17T00:00:00+01:00'),
  launchDateLabel: '17. Januar 2027',
  discountPercent: 20,
  year: 2026,
} as const;
