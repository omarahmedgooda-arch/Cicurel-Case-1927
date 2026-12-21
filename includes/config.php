<?php
// config.php - database settings in one place.
// Used by connect.php (the game) and tools/setup_db.php (the start.bat launcher).
// Defaults match the portable MariaDB that start.bat runs from server/ (port 3307, no password).
// With XAMPP instead: port 3306, and put your MySQL password in $DB_PASS.

$DB_HOST = '127.0.0.1';
$DB_PORT = 3307;
$DB_NAME = 'cicurel_case';
$DB_USER = 'root';
$DB_PASS = '';

// On a real hosting server (e.g. InfinityFree) the database values are different.
// Put them in config.local.php next to this file: it is never uploaded to GitHub,
// so the hosting password stays private.
if (file_exists(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}
