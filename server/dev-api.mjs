// Lokaler Entwicklungs-Server für das Kontaktformular (ersetzt PHP beim Entwickeln).
// Bildet public/api/contact.php nach: gleiche Validierung, gleiche Antworten.
// Produktiv läuft weiterhin die PHP-Datei auf dem IONOS-Webspace.
//
// Start:  npm run api      (oder zusammen mit der Webseite: npm start)
// Port:   3000 (der Angular-Dev-Server leitet /api dorthin weiter, siehe proxy.conf.json)
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.API_PORT ?? 3000);
const HOST = '127.0.0.1';
const MAX_BODY_BYTES = 24_576;
const RATE_LIMIT = { attempts: 5, windowMs: 15 * 60 * 1000 };
const CONFIG_KEYS = ['RESEND_API_KEY', 'RESEND_FROM', 'CONTACT_TO'];

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const attemptsByIp = new Map();

function loadConfig() {
  const values = {};
  for (const key of CONFIG_KEYS) if (process.env[key]) values[key] = process.env[key].trim();

  const envPath = resolve(projectRoot, '.env');
  if (existsSync(envPath)) {
    for (const rawLine of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      const separator = line.indexOf('=');
      const key = line.slice(0, separator).trim();
      if (!CONFIG_KEYS.includes(key)) continue;
      let value = line.slice(separator + 1).trim();
      if (value.length >= 2 && /^(["']).*\1$/.test(value)) value = value.slice(1, -1);
      values[key] = value;
    }
  }
  return values;
}

function cleanText(value, maxLength) {
  const text = typeof value === 'string' ? value : '';
  return text
    .trim()
    .replace(/<[^>]*>/g, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .slice(0, maxLength);
}

function rateLimitAllows(ip) {
  const now = Date.now();
  const recent = (attemptsByIp.get(ip) ?? []).filter((time) => now - time < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.attempts) {
    attemptsByIp.set(ip, recent);
    return false;
  }
  attemptsByIp.set(ip, [...recent, now]);
  return true;
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function handleContact(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { message: 'Methode nicht erlaubt.' });
  }

  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (error) {
    if (error.status === 413) return send(res, 413, { message: 'Die Anfrage ist zu groß.' });
    return send(res, 400, { message: 'Ungültige Anfrage.' });
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return send(res, 400, { message: 'Ungültige Anfrage.' });
  }

  // Honeypot: Bots füllen das versteckte Feld aus und bekommen scheinbar Erfolg.
  if (cleanText(body.website, 200) !== '') return send(res, 200, { ok: true });

  if (!rateLimitAllows(req.socket.remoteAddress ?? 'unknown')) {
    return send(res, 429, { message: 'Zu viele Anfragen. Bitte versuche es später noch einmal.' });
  }

  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 254);
  const company = cleanText(body.company, 160);
  const message = cleanText(body.message, 5000);
  const privacy = body.privacy === true;
  const discount = body.discount === true;

  if (!name || !email || message.length < 10 || !privacy) {
    return send(res, 400, { message: 'Bitte fülle alle Pflichtfelder vollständig aus.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return send(res, 400, { message: 'Bitte gib eine gültige E-Mail-Adresse ein.' });
  }

  const subject = `Neue Vorab-Anfrage von ${name.replace(/[\r\n]+/g, ' ')}`;
  const text =
    `Name: ${name}\nE-Mail: ${email}\nUnternehmen: ${company || '–'}\n` +
    `30-%-Aktion: ${discount ? 'Ja' : 'Nein'}\n\nNachricht:\n${message}`;

  const config = loadConfig();
  if (!config.RESEND_API_KEY || !config.RESEND_FROM || !config.CONTACT_TO) {
    // Ohne Zugangsdaten wird nichts versendet – die Nachricht erscheint nur hier im Terminal.
    console.warn(
      '\n[API] Resend ist nicht konfiguriert (.env fehlt oder unvollständig) – Testlauf ohne E-Mail-Versand.\n' +
        `[API] ${subject}\n${text}\n`,
    );
    return send(res, 200, { ok: true });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'User-Agent': 'KS-Media-Contact/1.0',
      },
      body: JSON.stringify({
        from: config.RESEND_FROM,
        to: [config.CONTACT_TO],
        reply_to: email,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      console.error(
        `[API] Resend-Fehler (HTTP ${response.status}):`,
        (await response.text()).slice(0, 500),
      );
      return send(res, 502, {
        message:
          'Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später erneut.',
      });
    }
    return send(res, 200, { ok: true });
  } catch (error) {
    console.error('[API] Resend nicht erreichbar:', error.message);
    return send(res, 502, {
      message:
        'Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später erneut.',
    });
  }
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', `http://${HOST}`);
  if (pathname.replace(/\/+$/, '') === '/api/contact') {
    handleContact(req, res).catch((error) => {
      console.error('[API] Unerwarteter Fehler:', error);
      send(res, 500, { message: 'Interner Fehler.' });
    });
  } else {
    send(res, 404, { message: 'Nicht gefunden.' });
  }
}).listen(PORT, HOST, () => {
  console.log(`[API] Kontakt-API läuft auf http://${HOST}:${PORT}/api/contact`);
});
