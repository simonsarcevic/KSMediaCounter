# KS Media Consulting – Countdown-Seite

Angular-Landingpage mit Countdown, Vorab-Angebot, Kontaktformular sowie Impressum und Datenschutz.
Das Kontaktformular versendet Anfragen über die [Resend](https://resend.com)-API.

## Schnellstart (WebStorm / Terminal)

Voraussetzung: Node.js ≥ 22.12 (kein PHP nötig).

```bash
npm install
npm start
```

→ Seite unter <http://localhost:4200>. In WebStorm stattdessen oben rechts die Run-Konfiguration
**„Start (Seite + Kontakt-API)"** wählen und auf ▶ klicken.

Kontaktformular lokal: ohne `.env` läuft es im **Testmodus** – die Nachricht erscheint nur im Terminal
(Tab „API"), es wird nichts versendet. Für echten Versand `.env.example` nach `.env` kopieren und
`RESEND_API_KEY` eintragen (die Absender-Domain muss bei Resend verifiziert sein).

## Befehle

| Befehl           | Wirkung                                                    |
| ---------------- | ---------------------------------------------------------- |
| `npm start`      | Webseite (Port 4200) + lokale Kontakt-API (Port 3000)      |
| `npm run web`    | nur die Webseite                                           |
| `npm run api`    | nur die lokale Kontakt-API                                 |
| `npm test`       | Unit-Tests (Vitest)                                        |
| `npm run build`  | Produktions-Build nach `dist/ks-media-consulting/browser/` |
| `npm run format` | Code mit Prettier formatieren                              |

## Projektstruktur

```text
src/
  index.html              Meta-Tags, SEO-Fallback-Inhalt
  styles.css              importiert src/styles/*
  styles/
    tokens.css            Farben, Schriften (CSS-Variablen)  ← Design hier ändern
    base.css, reveal.css, legal.css, fonts.css
  app/
    site.config.ts        Startdatum, Seitentitel, Rabatt, Jahr        ← Inhalte hier ändern
    app.routes.ts         /, /datenschutz, /impressum
    core/                 Services: Kontakt-API, Countdown-Rechnung, Seitentitel
    layout/               Header, Footer
    shared/               Logo, Einblend-Animation (appReveal)
    pages/
      home/               hero/, countdown/, offer/, contact-section/
      privacy/, imprint/  rechtliche Seiten (nur HTML)
public/                   Logos, Favicon, robots.txt, sitemap.xml, .htaccess, api/contact.php
server/dev-api.mjs        lokale Kontakt-API für die Entwicklung (Node)
scripts/                  Build-Hilfsskript für die Kontakt-Konfiguration
```

Typische Änderungen:

- **Countdown-Ziel / Rabatt / Jahr:** `src/app/site.config.ts`
- **Empfänger des Kontaktformulars:** `CONTACT_TO` in `.env` bzw. `api/contact-config.php`
- **Farben:** `src/styles/tokens.css`
- **Texte „Über uns“ und Angebot:** `src/app/pages/home/offer/offer.html` (Stichpunkte in `offer.ts`)
- **Impressum / Datenschutz:** `src/app/pages/imprint/imprint.html`, `…/privacy/privacy.html`

## Veröffentlichung (IONOS)

1. `.env` mit `RESEND_API_KEY`, `RESEND_FROM`, `CONTACT_TO` anlegen (oder nach dem Build auf dem Server
   `api/contact-config.php` aus `contact-config.php.example` erstellen).
2. `npm run build` – schreibt bei vorhandener `.env` automatisch die geschützte `api/contact-config.php` in den Build.
3. Den **Inhalt** von `dist/ks-media-consulting/browser/` (inkl. `.htaccess` und `api/`) auf den Webspace hochladen.

Produktiv verarbeitet `api/contact.php` (PHP 8.1+ mit cURL) das Formular; lokal übernimmt das `server/dev-api.mjs`.
Beide verwenden dieselbe Validierung und dieselben Antworten.

## Hinweise

- Schriften (Figtree, Josefin Sans, Libre Caslon Text) werden lokal aus `@fontsource/*` ausgeliefert –
  es gibt keinen Abruf bei Google Fonts mehr.
- `.env` und `public/api/contact-config.php` stehen in `.gitignore`; Zugangsdaten gehören nie ins Repository.
