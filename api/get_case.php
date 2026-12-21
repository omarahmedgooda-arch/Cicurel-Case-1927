<?php
// get_case.php - GET: everything the game needs to draw the case
// The right answers (is_lie, correct_clue_id) and the replies are NOT sent,
// so they cannot be read in DevTools. check_answer.php checks them on the server.
require __DIR__ . '/../includes/connect.php';
require __DIR__ . '/../includes/api_helpers.php';

require_method('GET');

$clues = $pdo->query(
    'SELECT id, code, title, place, observation, clue_text, source
     FROM clues ORDER BY sort_order'
)->fetchAll();

$questions = $pdo->query(
    'SELECT id, suspect_code, suspect_name, statement, statement_voice, points
     FROM questions WHERE is_active = 1 ORDER BY sort_order'
)->fetchAll();

$contradictions = $pdo->query(
    'SELECT id, topic, version_a, source_a, version_b, source_b, is_final_key
     FROM contradictions ORDER BY sort_order'
)->fetchAll();

send_json([
    'time_limit'     => TIME_LIMIT_SECONDS,
    'clues'          => $clues,
    'questions'      => $questions,
    'contradictions' => $contradictions,
]);
