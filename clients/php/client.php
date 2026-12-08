<?php

declare(strict_types=1);

const DEFAULT_API_ENDPOINT = 'http://localhost:8080/translator-restfull-webservice-1.0-SNAPSHOT/api/translator/translate';

/**
 * Reads key=value pairs from a .env file into an associative array.
 */
function readEnvConfig(string $filePath): array
{
    if (!is_file($filePath)) {
        return [];
    }

    $config = [];
    $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];

    foreach ($lines as $rawLine) {
        $line = trim($rawLine);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $config[trim($key)] = trim($value);
    }

    return $config;
}

/**
 * Sends a translation request to the REST API and returns the translated text.
 */
function requestTranslation(
    string $endpoint,
    string $username,
    string $password,
    string $text,
    string $sourceLanguage = 'English',
    string $targetLanguage = 'Moroccan Darija'
): string {
    $payload = json_encode([
        'text' => $text,
        'sourceLanguage' => $sourceLanguage,
        'targetLanguage' => $targetLanguage,
    ], JSON_THROW_ON_ERROR);

    $handle = curl_init($endpoint);
    curl_setopt_array($handle, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 60,
        CURLOPT_HTTPAUTH => CURLAUTH_BASIC,
        CURLOPT_USERPWD => $username . ':' . $password,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => $payload,
    ]);

    $rawResponse = curl_exec($handle);
    if ($rawResponse === false) {
        return 'Request failed: ' . curl_error($handle);
    }

    $statusCode = curl_getinfo($handle, CURLINFO_HTTP_CODE);
    $decoded = json_decode((string) $rawResponse, true);

    if ($statusCode < 200 || $statusCode >= 300 || !is_array($decoded)) {
        return "API error ($statusCode): $rawResponse";
    }

    return $decoded['translatedText'] ?? "Unexpected response: $rawResponse";
}

$env = readEnvConfig(__DIR__ . '/../.env');
$apiUrl = !empty($env['TR_URL']) ? $env['TR_URL'] : DEFAULT_API_ENDPOINT;
$apiUser = $env['TR_USER'] ?? '';
$apiPass = $env['TR_PASS'] ?? '';

if (PHP_SAPI === 'cli') {
    echo "English -> Moroccan Darija Translator\n";
    $input = readline('Text: ');
    if ($input !== false && trim($input) !== '') {
        echo "\nTranslated: " . requestTranslation($apiUrl, $apiUser, $apiPass, $input) . "\n";
    }
    exit(0);
}

$submittedText = $_POST['text'] ?? '';
$translationOutput = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && trim($submittedText) !== '') {
    $translationOutput = requestTranslation($apiUrl, $apiUser, $apiPass, $submittedText);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Darija Translator</title>
</head>
<body>
    <form method="post">
        <input type="text" name="text" placeholder="Enter English text" value="<?= htmlspecialchars($submittedText, ENT_QUOTES, 'UTF-8') ?>">
        <button type="submit">Translate</button>
    </form>
    <?php if ($translationOutput !== ''): ?>
        <p><?= htmlspecialchars($translationOutput, ENT_QUOTES, 'UTF-8') ?></p>
    <?php endif; ?>
</body>
</html>
