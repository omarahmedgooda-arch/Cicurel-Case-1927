<?php
// logout.php - POST only (with CSRF), so a link on another site cannot log us out
require __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    unset($_SESSION['admin_id'], $_SESSION['admin_name']);
    session_regenerate_id(true);
}
header('Location: login.php');
exit;
