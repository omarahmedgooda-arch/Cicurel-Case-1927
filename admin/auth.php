<?php
// auth.php - included at the top of every admin page.
// Gives: the database ($pdo), the login check, CSRF protection and e() for safe output.
require __DIR__ . '/../includes/connect.php';

session_start();

// Short name for htmlspecialchars: EVERY value printed into HTML goes through e()
function e($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

// Pages call this to block visitors who are not logged in
function require_login(): void
{
    if (empty($_SESSION['admin_id'])) {
        header('Location: login.php');
        exit;
    }
}

// CSRF token: a random secret put in every form, so other sites cannot submit our forms
function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function check_csrf(): void
{
    if (!hash_equals(csrf_token(), $_POST['csrf'] ?? '')) {
        http_response_code(403);
        exit('Invalid form token. Go back and try again.');
    }
}

// One-time message shown on the next page (e.g. "question saved")
function flash(?string $message = null): ?string
{
    if ($message !== null) {
        $_SESSION['flash'] = $message;
        return null;
    }
    $text = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $text;
}
