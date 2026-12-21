<?php
// save_result.php - POST {accused}: ends the game, calculates the score and saves it
// The score is calculated HERE from the session, never trusted from JavaScript.
require __DIR__ . '/../includes/connect.php';
require __DIR__ . '/../includes/api_helpers.php';

require_method('POST');
require_game();

// The four possible final accusations (whitelist)
const ACCUSED_CHOICES = ['jacoel', 'moramarco', 'christo', 'dagaro'];

$body = read_json_body();
$accused = $body['accused'] ?? '';
if (!in_array($accused, ACCUSED_CHOICES, true)) {
    send_json(['error' => 'Invalid choice'], 422);
}

$game = $_SESSION['game'];
$timeLeft = time_left();

// 1) points earned in the interrogation room (added up by check_answer.php)
$questionPoints = $game['points'];

// 2) time bonus: 2 points for every full minute left
$timePoints = intdiv($timeLeft, 60) * 2;

$score = $questionPoints + $timePoints;

// how many suspects the player read right
$solved = count(array_filter($game['answers'], fn($answer) => $answer['solved']));

// Rank = the highest rank whose minimum score we reached
$stmt = $pdo->prepare('SELECT title, comment FROM ranks WHERE min_score <= ? ORDER BY min_score DESC LIMIT 1');
$stmt->execute([$score]);
$rank = $stmt->fetch() ?: ['title' => 'مخبر مبتدئ', 'comment' => ''];

$totalQuestions = (int) $pdo->query('SELECT COUNT(*) FROM questions WHERE is_active = 1')->fetchColumn();

$stmt = $pdo->prepare(
    'INSERT INTO results (player_name, score, correct_answers, total_questions, time_left_seconds, rank_title, accused)
     VALUES (?, ?, ?, ?, ?, ?, ?)'
);
$stmt->execute([$game['player_name'], $score, $solved, $totalQuestions, $timeLeft, $rank['title'], $accused]);

// The game is over: clear it so the same session cannot save twice
unset($_SESSION['game']);

send_json([
    'score'           => $score,
    'question_points' => $questionPoints,
    'time_points'     => $timePoints,
    'correct_answers' => $solved,
    'total_questions' => $totalQuestions,
    'rank_title'      => $rank['title'],
    'rank_comment'    => $rank['comment'],
]);
