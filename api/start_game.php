<?php
// start_game.php - POST: starts a new game in the session
// The detective is a fixed character, so the player does not send a name.
require __DIR__ . '/../includes/api_helpers.php';

require_method('POST');

const DETECTIVE_NAME = 'كمال الأنصاري أفندي';

$_SESSION['game'] = [
    'player_name' => DETECTIVE_NAME,
    'started_at'  => time(),
    'penalty'     => 0,    // seconds lost by wrong objections
    'answers'     => [],   // question_id => ['solved' => bool, 'tries' => wrong tries]
    'points'      => 0,    // points earned in the interrogation room
];

send_json(['ok' => true, 'time_left' => time_left()]);
