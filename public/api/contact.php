<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function configValue(array $config, string $key): string
{
    $value = $config[$key] ?? getenv($key) ?: '';
    return trim(is_string($value) ? $value : '');
}

function loadEnvFile(string $path): array
{
    if (!is_file($path) || !is_readable($path)) return [];
    $values = [];
    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) continue;
        [$key, $value] = array_map('trim', explode('=', $line, 2));
        if (!in_array($key, ['RESEND_API_KEY', 'RESEND_FROM', 'CONTACT_TO'], true)) continue;
        if (strlen($value) >= 2 && (($value[0] === '"' && str_ends_with($value, '"')) || ($value[0] === "'" && str_ends_with($value, "'")))) {
            $value = substr($value, 1, -1);
        }
        $values[$key] = $value;
    }
    return $values;
}

function cleanText(mixed $value, int $maxLength): string
{
    $text = trim(is_string($value) ? $value : '');
    $text = strip_tags($text);
    $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text) ?? '';
    return function_exists('mb_substr') ? mb_substr($text, 0, $maxLength) : substr($text, 0, $maxLength);
}

function textLength(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function rateLimitAllows(string $ip): bool
{
    $file = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'ks-contact-' . hash('sha256', $ip) . '.json';
    $handle = @fopen($file, 'c+');
    if ($handle === false || !flock($handle, LOCK_EX)) {
        if (is_resource($handle)) fclose($handle);
        return true;
    }

    $now = time();
    $contents = stream_get_contents($handle);
    $attempts = json_decode($contents ?: '[]', true);
    if (!is_array($attempts)) $attempts = [];
    $attempts = array_values(array_filter($attempts, static fn ($time): bool => is_int($time) && $now - $time < 900));

    if (count($attempts) >= 5) {
        flock($handle, LOCK_UN);
        fclose($handle);
        return false;
    }

    $attempts[] = $now;
    rewind($handle);
    ftruncate($handle, 0);
    fwrite($handle, json_encode($attempts));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    return true;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['message' => 'Methode nicht erlaubt.']);
}

$contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($contentLength > 24576) {
    respond(413, ['message' => 'Die Anfrage ist zu groß.']);
}

$rawBody = file_get_contents('php://input');
if ($rawBody === false || strlen($rawBody) > 24576) {
    respond(400, ['message' => 'Die Anfrage konnte nicht gelesen werden.']);
}

try {
    $body = json_decode($rawBody, true, 16, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    respond(400, ['message' => 'Ungültige Anfrage.']);
}

if (!is_array($body)) {
    respond(400, ['message' => 'Ungültige Anfrage.']);
}

$website = cleanText($body['website'] ?? '', 200);
if ($website !== '') {
    respond(200, ['ok' => true]);
}

$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
if (!rateLimitAllows($ip)) {
    respond(429, ['message' => 'Zu viele Anfragen. Bitte versuche es später noch einmal.']);
}

$name = cleanText($body['name'] ?? '', 120);
$email = cleanText($body['email'] ?? '', 254);
$company = cleanText($body['company'] ?? '', 160);
$message = cleanText($body['message'] ?? '', 5000);
$privacy = ($body['privacy'] ?? false) === true;
$discount = ($body['discount'] ?? false) === true;

if ($name === '' || $email === '' || textLength($message) < 10 || !$privacy) {
    respond(400, ['message' => 'Bitte fülle alle Pflichtfelder vollständig aus.']);
}

if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    respond(400, ['message' => 'Bitte gib eine gültige E-Mail-Adresse ein.']);
}

$config = loadEnvFile(dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . '.env');
$configFile = __DIR__ . DIRECTORY_SEPARATOR . 'contact-config.php';
if (is_file($configFile)) {
    $loadedConfig = require $configFile;
    if (is_array($loadedConfig)) $config = array_merge($config, $loadedConfig);
}

$apiKey = configValue($config, 'RESEND_API_KEY');
$from = configValue($config, 'RESEND_FROM');
$to = configValue($config, 'CONTACT_TO');

if ($apiKey === '' || $from === '' || $to === '') {
    error_log('Resend ist nicht vollständig konfiguriert.');
    respond(503, ['message' => 'Das Kontaktformular ist gerade nicht verfügbar. Bitte versuche es später erneut.']);
}

if (!function_exists('curl_init')) {
    error_log('Die PHP-cURL-Erweiterung ist nicht verfügbar.');
    respond(503, ['message' => 'Das Kontaktformular ist gerade nicht verfügbar. Bitte versuche es später erneut.']);
}

$subjectName = str_replace(["\r", "\n"], ' ', $name);
$payload = [
    'from' => $from,
    'to' => [$to],
    'reply_to' => $email,
    'subject' => 'Neue Vorab-Anfrage von ' . $subjectName,
    'text' => "Name: {$name}\nE-Mail: {$email}\nUnternehmen: " . ($company !== '' ? $company : '–')
        . "\n30-%-Aktion: " . ($discount ? 'Ja' : 'Nein') . "\n\nNachricht:\n{$message}",
];

$curl = curl_init('https://api.resend.com/emails');
curl_setopt_array($curl, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: application/json',
        'User-Agent: KS-Media-Contact/1.0',
    ],
    CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
]);

$responseBody = curl_exec($curl);
$statusCode = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
$curlError = curl_error($curl);
curl_close($curl);

if ($responseBody === false || $curlError !== '' || $statusCode < 200 || $statusCode >= 300) {
    error_log('Resend-Fehler (HTTP ' . $statusCode . '): ' . ($curlError !== '' ? $curlError : substr((string) $responseBody, 0, 500)));
    respond(502, ['message' => 'Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später erneut.']);
}

respond(200, ['ok' => true]);
