<?php
/*
 * Serves /jobs/<id> (see deploy/*.htaccess): the app's usual page, with the job's own
 * title, description and image in its preview tags, so a job link shared on
 * WhatsApp, X, Facebook or LinkedIn shows the job, not the general preview.
 * Those apps read the page without running the app, so the tags have to be
 * in the page itself.
 *
 * The job's preview comes from the API (/share/jobs/<id>.json) and is kept
 * for 10 minutes. If the API is slow or down, the page goes out unchanged.
 */

const API = [
    'studentx.co.ke' => 'https://api.studentx.co.ke',
    'www.studentx.co.ke' => 'https://api.studentx.co.ke',
    'staging.studentx.co.ke' => 'https://staging.api.studentx.co.ke',
];
const KEEP_FOR = 600;
// After a failed request, wait this long before asking again, so pages aren't each held up.
const RETRY_AFTER = 60;
const WAIT = 2;

function preview(string $id): ?array
{
    $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
    $api = getenv('STUDENTX_API') ?: (API[$host] ?? null);
    if (!$api) {
        return null;
    }
    $kept = sys_get_temp_dir() . '/studentx-job-' . md5($api . $id) . '.json';
    if (is_file($kept)) {
        $found = json_decode((string) @file_get_contents($kept), true);
        $failed = !is_array($found) || !empty($found['failed']);
        if (time() - filemtime($kept) < ($failed ? RETRY_AFTER : KEEP_FOR)) {
            return $failed ? null : $found;
        }
    }

    $url = "$api/share/jobs/" . rawurlencode($id) . '.json';
    if (function_exists('curl_init')) {
        $request = curl_init($url);
        curl_setopt_array($request, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => WAIT,
            CURLOPT_TIMEOUT => WAIT,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
        ]);
        $body = curl_exec($request);
        $status = curl_getinfo($request, CURLINFO_RESPONSE_CODE);
    } else {
        $body = @file_get_contents($url, false, stream_context_create(
            ['http' => ['timeout' => WAIT, 'ignore_errors' => true, 'header' => 'Accept: application/json']]));
        $status = preg_match('/^HTTP\/\S+ (\d+)/', $http_response_header[0] ?? '', $m) ? (int) $m[1] : 0;
    }
    // 404 is a real answer (a listing never published, with a general preview); anything else is a problem.
    $found = $body !== false && in_array($status, [200, 404], true) ? json_decode($body, true) : null;
    if (!is_array($found) || !isset($found['title'], $found['description'])) {
        @file_put_contents($kept, '{"failed": true}', LOCK_EX);
        return null;
    }
    @file_put_contents($kept, json_encode($found), LOCK_EX);
    return $found;
}

function tags(array $preview): string
{
    $e = fn ($text) => htmlspecialchars((string) $text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $title = $e($preview['title']);
    $description = $e($preview['description']);
    $lines = [
        '<title>' . (str_contains($title, 'StudentX') ? $title : "$title | StudentX") . '</title>',
        "<meta name=\"description\" content=\"$description\" />",
        '<meta property="og:site_name" content="StudentX" />',
        '<meta property="og:type" content="website" />',
        "<meta property=\"og:title\" content=\"$title\" />",
        "<meta property=\"og:description\" content=\"$description\" />",
        '<meta name="twitter:card" content="summary" />',
        "<meta name=\"twitter:title\" content=\"$title\" />",
        "<meta name=\"twitter:description\" content=\"$description\" />",
    ];
    if (!empty($preview['url'])) {
        $lines[] = '<meta property="og:url" content="' . $e($preview['url']) . '" />';
    }
    if (!empty($preview['image'])) {
        $lines[] = '<meta property="og:image" content="' . $e($preview['image']) . '" />';
        $lines[] = '<meta name="twitter:image" content="' . $e($preview['image']) . '" />';
    }
    return '  ' . implode("\n  ", $lines) . "\n";
}

$page = @file_get_contents(__DIR__ . '/index.html');
if ($page === false) {
    http_response_code(503);
    exit;
}
header('Content-Type: text/html; charset=UTF-8');
// Like index.html itself: always checked again, as each release changes it.
header('Cache-Control: no-cache');

$id = (string) ($_GET['id'] ?? '');
$preview = preg_match('/^[A-Za-z0-9-]{1,64}$/', $id) ? preview($id) : null;
if ($preview) {
    // Swap the general title, description and preview tags for the job's own.
    $page = preg_replace('/<title>.*?<\/title>\s*/is', '', $page, 1);
    $page = preg_replace('/<meta\s+(?:name|property)="(?:description|og:[^"]*|twitter:[^"]*)"[^>]*>\s*/is', '', $page);
    $end = stripos($page, '</head>');
    if ($end !== false) {
        $page = substr_replace($page, tags($preview), $end, 0);
    }
}
echo $page;
