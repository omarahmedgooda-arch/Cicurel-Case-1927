<?php
// api_helpers.php - small functions shared by every file in /api
// Keeping them here means each endpoint stays short and easy to read.

session_start();   // the running game (answers, score, start time) lives in the PHP session

const TIME_LIMIT_SECONDS = 900;   // 15 minutes before the Hakimdar closes the case
const WRONG_PENALTY_SECONDS = 30; // a wrong objection in the interrogation room costs time

// Send an array as JSON and stop the script
function send_json(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    // JSON_UNESCAPED_UNICODE keeps Arabic readable in the browser's Network tab
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Read the JSON body sent by fetch() (Lecture 09: POST JSON)
function read_json_body(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

// Only allow the HTTP method this endpoint expects
function require_method(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        send_json(['error' => 'Method not allowed'], 405);
    }
}

// Stop if the player has not pressed "start" yet
function require_game(): void
{
    if (!isset($_SESSION['game'])) {
        send_json(['error' => 'No game started'], 400);
    }
}

// Seconds left on the clock, calculated on the server so it cannot be faked.
// Wrong objections add penalty seconds. A paused game does not lose time.
function time_left(): int
{
    $game = $_SESSION['game'];
    $now  = $game['paused_at'] ?? time();   // while paused, the clock stands still
    $used = $now - $game['started_at'] + $game['penalty'];
    return max(0, TIME_LIMIT_SECONDS - $used);
}
