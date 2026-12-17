import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(projectRoot, '.env');
const outputPath = resolve(
  projectRoot,
  'dist',
  'ks-media-consulting',
  'browser',
  'api',
  'contact-config.php',
);
const requiredKeys = ['RESEND_API_KEY', 'RESEND_FROM', 'CONTACT_TO'];

if (!existsSync(envPath)) {
  console.warn('Keine .env gefunden: Kontaktkonfiguration wurde nicht in den Build geschrieben.');
  process.exit(0);
}

const values = {};
for (const rawLine of (await readFile(envPath, 'utf8')).split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#') || !line.includes('=')) continue;
  const separator = line.indexOf('=');
  const key = line.slice(0, separator).trim();
  if (!requiredKeys.includes(key)) continue;
  let value = line.slice(separator + 1).trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1);
  }
  values[key] = value;
}

const missingKeys = requiredKeys.filter((key) => !values[key]);
if (missingKeys.length > 0) {
  throw new Error(`Kontaktkonfiguration unvollständig: ${missingKeys.join(', ')}`);
}

const phpString = (value) => `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const php = `<?php

declare(strict_types=1);

return [
    'RESEND_API_KEY' => ${phpString(values.RESEND_API_KEY)},
    'RESEND_FROM' => ${phpString(values.RESEND_FROM)},
    'CONTACT_TO' => ${phpString(values.CONTACT_TO)},
];
`;

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, php, { encoding: 'utf8', mode: 0o600 });
console.log('Geschützte Kontaktkonfiguration wurde für den IONOS-Build erstellt.');
