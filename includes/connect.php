<?php
// connect.php - one shared database connection (PDO), same style as Lab10.
// Every PHP file that needs the database does: require __DIR__ . '/../includes/connect.php';

// Host, database name, user and password live in config.php
require __DIR__ . '/config.php';

// charset=utf8mb4 so Arabic text comes back correctly
$dsn = "mysql:host=$DB_HOST;port=$DB_PORT;dbname=$DB_NAME;charset=utf8mb4";

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // throw errors instead of failing silently
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // rows come back as ["column" => value]
    PDO::ATTR_EMULATE_PREPARES   => false,                  // real prepared statements (safer, keeps int types)
];

try {
    $pdo = new PDO($dsn, $DB_USER, $DB_PASS, $options);
} catch (PDOException $e) {
    // Log the real reason for us, show a short message to the visitor
    // (printing $e->getMessage() could reveal server details)
    error_log($e->getMessage());
    http_response_code(500);
    echo "<h1>Database connection failed</h1>";
    exit;
}
