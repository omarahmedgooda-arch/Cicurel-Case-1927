<?php
// build_hosting_sql.php - makes ONE .sql file for shared hosting (phpMyAdmin Import).
// Why: hosting gives you a ready database and forbids CREATE/DROP DATABASE and USE,
// so those lines are removed from schema.sql + seed.sql.
// It also replaces the default admin password with a new one (the default is public on GitHub).
//
// Usage: php tools/build_hosting_sql.php <new-admin-password> > hosting.sql

if ($argc < 2 || strlen($argv[1]) < 10) {
    fwrite(STDERR, "Usage: php tools/build_hosting_sql.php <new-admin-password (10+ chars)>\n");
    exit(1);
}

$sql = file_get_contents(__DIR__ . '/../database/schema.sql') . "\n"
     . file_get_contents(__DIR__ . '/../database/seed.sql');

// Drop the database-level lines; the hosting database is already selected
$sql = preg_replace('/^\s*(DROP DATABASE|CREATE DATABASE|USE)\b[^;]*;\s*$/mi', '', $sql);

// Hosting databases often default to latin1, which turns Arabic into "????":
// give every table utf8mb4 explicitly
$sql = str_replace(') ENGINE=InnoDB;', ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;', $sql);

// New admin password hash instead of the public default one
$hash = password_hash($argv[1], PASSWORD_DEFAULT);
// (a callback, because "$2y$10..." in a plain replacement string would be read as $2 / $10 back-references)
$sql = preg_replace_callback("/\('admin', '\\$2y\\$[^']+'\)/", fn() => "('admin', '$hash')", $sql, 1, $count);
// The seed comment names the old default password; it no longer applies here
$sql = preg_replace('/^-- username: admin .*$/m', '-- username: admin   (password set by build_hosting_sql.php)', $sql);
if ($count !== 1) {
    fwrite(STDERR, "Admin row not found in seed.sql\n");
    exit(1);
}

echo "-- Cicurel Case 1927 - hosting import (schema + seed). Import into the empty hosting database.\n";
echo $sql;
