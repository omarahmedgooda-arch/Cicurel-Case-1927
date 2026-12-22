<?php
// pause_game.php - POST {paused: true|false}: stops or restarts the game clock.
// The clock lives on the server, so pausing must happen here too (otherwise time_left keeps falling).
require __DIR__ . '/../includes/api_helpers.php';

require_method('POST');
require_game();

$body   = read_json_body();
$paused = !empty($body['paused']);
$game   = &$_SESSION['game'];   // & = change the session itself, not a copy

if ($paused && !isset($game['paused_at'])) {
    $game['paused_at'] = time();                        // remember when the pause started
} elseif (!$paused && isset($game['paused_at'])) {
    $game['started_at'] += time() - $game['paused_at']; // move the start forward by the paused time
    unset($game['paused_at']);
}
unset($game);

send_json(['ok' => true, 'paused' => $paused, 'time_left' => time_left()]);
