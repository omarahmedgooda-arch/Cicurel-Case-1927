<?php
// setup_db.php - run by start.bat from the command line.
// Checks that MySQL is reachable and imports schema.sql + seed.sql
// only when the cicurel_case database is missing (so saved results are kept).
// Exit code 0 = ready, 1 = problem (start.bat shows the message and stops).

if (PHP_SAPI !== 'cli') {
    exit('Run this file from the command line only.');
}

require __DIR__ . '/../includes/config.php';

try {
    // No dbname yet: the database may not exist
    $pdo = new PDO("mysql:host=$DB_HOST;port=$DB_PORT;charset=utf8mb4", $DB_USER, $DB_PASS, [
        PDO::ATTR_ERRMODE          => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => true, // lets exec() run a whole .sql file at once
    ]);
} catch (PDOException $e) {
    echo "  [X] Cannot log in to MySQL: " . $e->getMessage() . "\n";
    echo "      Check the password in includes\\config.php\n";
    exit(1);
}

$stmt = $pdo->prepare('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ?');
$stmt->execute([$DB_NAME]);

$exists = (int) $stmt->fetchColumn() > 0;

// An old copy of the game data (before the interrogation-room version) is replaced
// automatically: the new version has a "clues" table.
if ($exists) {
    $check = $pdo->prepare('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ? AND table_name = ?');
    $check->execute([$DB_NAME, 'clues']);
    if ((int) $check->fetchColumn() === 0) {
        echo "  [..] Old game data found: updating it.\n";
        $exists = false;
    }
}

// The story text in seed.sql changed since the last import -> import again.
// (the fingerprint of the last imported seed.sql is kept in tools/last_seed.txt)
$seedHash = md5_file(__DIR__ . '/../database/seed.sql');
$hashFile = __DIR__ . '/last_seed.txt';
if ($exists && is_file($hashFile) && trim(file_get_contents($hashFile)) !== $seedHash) {
    echo "  [..] The game text was updated: importing it again.\n";
    $exists = false;
}

if ($exists && !in_array('--reset', $argv, true)) {
    if (!is_file($hashFile)) file_put_contents($hashFile, $seedHash);
    echo "  [OK] Database '$DB_NAME' already exists.\n";
    exit(0);
}

// Re-importing drops the database: keep the players' saved results and put them back after.
try {
    $savedResults = $pdo->query("SELECT player_name, score, correct_answers, total_questions, time_left_seconds, rank_title, accused, created_at FROM `$DB_NAME`.results")->fetchAll(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    $savedResults = [];   // no database or no results table yet: nothing to keep
}

echo "  [..] Importing database (schema + seed)...\n";
foreach (['schema.sql', 'seed.sql'] as $file) {
    $sql = file_get_contents(__DIR__ . '/../database/' . $file);
    try {
        $pdo->exec($sql);
    } catch (PDOException $e) {
        echo "  [X] $file failed: " . $e->getMessage() . "\n";
        exit(1);
    }
    echo "  [OK] $file imported.\n";
}

// Re-open with the database selected and confirm the questions are there
$pdo = new PDO("mysql:host=$DB_HOST;port=$DB_PORT;dbname=$DB_NAME;charset=utf8mb4", $DB_USER, $DB_PASS);
$count = (int) $pdo->query('SELECT COUNT(*) FROM questions')->fetchColumn();
echo "  [OK] $count questions loaded.\n";

if ($savedResults) {
    $insert = $pdo->prepare('INSERT INTO results (player_name, score, correct_answers, total_questions, time_left_seconds, rank_title, accused, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    foreach ($savedResults as $row) {
        $insert->execute(array_values($row));
    }
    echo "  [OK] " . count($savedResults) . " saved results kept.\n";
}
file_put_contents($hashFile, $seedHash);
exit($count > 0 ? 0 : 1);
