<?php
// leaderboard.php - GET: the 10 best detectives, shown on the final screen
require __DIR__ . '/../includes/connect.php';
require __DIR__ . '/../includes/api_helpers.php';

require_method('GET');

$rows = $pdo->query(
    'SELECT score, rank_title, created_at
     FROM results ORDER BY score DESC, time_left_seconds DESC LIMIT 10'
)->fetchAll();

// JavaScript shows these values with textContent (never innerHTML)
send_json(['leaderboard' => $rows]);
