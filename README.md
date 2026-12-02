# KS Media Consulting – Countdown

Responsive Angular-Landingpage mit einem PHP-Kontaktformular. Das Formular wird serverseitig validiert und versendet Anfragen über die Resend-API.

## Voraussetzungen

- Node.js und npm für Entwicklung und Build
- PHP 8.1 oder neuer mit aktivierter cURL-Erweiterung für das Kontaktformular
- Verifizierte Absenderdomain bei Resend

## Lokale Einrichtung

1. Abhängigkeiten installieren:

```bash
npm install
```

2. Entweder die vorhandene `.env` mit `RESEND_API_KEY`, `RESEND_FROM` und `CONTACT_TO` weiterverwenden oder `public/api/contact-config.php.example` nach `public/api/contact-config.php` kopieren und dort die Werte eintragen. Die Absenderdomain von `RESEND_FROM` muss bei Resend verifiziert sein.
3. Anwendung starten:

```bash
npm start
```

Die Website läuft anschließend unter `http://localhost:4200`. Der Angular-Entwicklungsserver leitet `/api/contact` an den lokalen PHP-Server auf Port 3000 weiter.

Für die lokale Entwicklung liest PHP zuerst die bestehende `.env`. Eine vorhandene `contact-config.php` überschreibt diese Werte. Beide Dateien werden von Git ignoriert; Zugangsdaten dürfen nicht in `contact-config.php.example` eingetragen werden.

## Produktionsbuild

```bash
npm run build
```

Der fertige Upload-Ordner ist:

```text
dist/CountDownSeite/browser/
```

Wenn im Projektstamm eine vollständige `.env` vorhanden ist, erzeugt der Build automatisch die geschützte Datei `api/contact-config.php` im Upload-Ordner. Die Zugangsdaten werden dabei nicht im JavaScript-Bundle veröffentlicht.

## Veröffentlichung bei IONOS

1. Produktionsbuild erstellen.
2. Prüfen, dass `api/contact-config.php` und `api/.htaccess` im Build-Ordner vorhanden sind. Den Inhalt der Konfigurationsdatei nicht veröffentlichen oder weitergeben.
3. Den **Inhalt** von `dist/CountDownSeite/browser/` per SFTP/FTPS in das mit der Domain verbundene Webverzeichnis hochladen.
4. Darauf achten, dass auch die beiden `.htaccess`-Dateien übertragen werden.
5. Die Website und das Kontaktformular über die öffentliche HTTPS-Domain testen.

Die `.htaccess` im Hauptverzeichnis aktiviert den Angular-Fallback und Sicherheitsheader. Die Datei in `api/` verhindert direkten Zugriff auf die Konfiguration. Der PHP-Endpunkt begrenzt Anfragen pro IP, validiert alle Pflichtfelder und enthält ein unsichtbares Honeypot-Feld gegen einfache Bots.

## Entwicklung

Frontend und PHP-Server können auch getrennt gestartet werden:

```bash
npm run dev:server
npm run dev:web
```

`npm start` und `npm run dev` starten dagegen immer beide Dienste gemeinsam. Ein allein laufender Angular-Server kann das Kontaktformular nicht verarbeiten und antwortet am API-Pfad mit `502 Bad Gateway`.

## Suchmaschinenoptimierung

Die Hauptadresse ist `https://ksmediaconsulting.de/`. Canonical-URL, Open-Graph-Metadaten und strukturierte Daten stehen in `src/index.html`. `public/robots.txt` und `public/sitemap.xml` werden beim Build mit ausgeliefert. Bei einem Domainwechsel diese drei Dateien gemeinsam aktualisieren.

## Countdown-Zieldatum

Das Zieldatum steht in `src/app/app.ts` in `targetDate`. Aktuell ist der 1. Januar 2027 um 00:00 Uhr (Europe/Berlin) eingestellt.
