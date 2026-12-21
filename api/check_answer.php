<?php
// check_answer.php - POST {question_id, clue_id}: the player's move in the interrogation room
//   clue_id > 0 -> "objection!" with this clue (the player thinks the suspect is lying)
//   clue_id = 0 -> "I believe him"
// The player can try again after a wrong move, but it costs time and half the points.
require __DIR__ . '/../includes/connect.php';
require __DIR__ . '/../includes/api_helpers.php';

require_method('POST');
require_game();

$body = read_json_body();
$questionId = (int) ($body['question_id'] ?? 0);
$clueId     = (int) ($body['clue_id'] ?? -1);

if ($clueId < 0) {
    send_json(['error' => 'Invalid clue'], 422);
}

$answer = $_SESSION['game']['answers'][$questionId] ?? ['solved' => false, 'tries' => 0];
if ($answer['solved']) {
    send_json(['error' => 'Already solved'], 409);
}

// Prepared statement: the ids from the browser never go straight into SQL.
// LEFT JOIN: the reward clue is optional (NULL for most suspects).
$stmt = $pdo->prepare(
    'SELECT q.is_lie, q.correct_clue_id, q.reply_text, q.reply_voice, q.points,
            c.id AS reward_id, c.title AS reward_title, c.clue_text AS reward_text
     FROM questions q
     LEFT JOIN clues c ON c.id = q.reward_clue_id
     WHERE q.id = ? AND q.is_active = 1'
);
$stmt->execute([$questionId]);
$question = $stmt->fetch();

if (!$question) {
    send_json(['error' => 'Question not found'], 404);
}

// A lie is beaten by the right clue; the truth is "beaten" by believing it
$isCorrect = $question['is_lie']
    ? $clueId === (int) $question['correct_clue_id']
    : $clueId === 0;

$points = 0;
if ($isCorrect) {
    // full points on the first try, half after a mistake
    $points = $answer['tries'] === 0 ? (int) $question['points'] : intdiv((int) $question['points'], 2);
    $answer['solved'] = true;
    $_SESSION['game']['points'] += $points;
} else {
    $answer['tries']++;
    $_SESSION['game']['penalty'] += WRONG_PENALTY_SECONDS;
}
$_SESSION['game']['answers'][$questionId] = $answer;

send_json([
    'correct'     => $isCorrect,
    'points'      => $points,
    // the reply and the new clue are only given for the right move
    'reply_text'  => $isCorrect ? $question['reply_text'] : null,
    'reply_voice' => $isCorrect ? $question['reply_voice'] : null,
    'reward_clue' => $isCorrect && $question['reward_id'] ? [
        'id'    => (int) $question['reward_id'],
        'title' => $question['reward_title'],
        'text'  => $question['reward_text'],
    ] : null,
    'time_left'   => time_left(),
]);
