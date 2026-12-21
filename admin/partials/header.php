<?php
// header.php - top of every admin page (Bootstrap layout + navbar)
// $pageTitle is set by the page before including this file.
?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ctext y=%22.9em%22 font-size=%2290%22%3E%F0%9F%94%8D%3C/text%3E%3C/svg%3E">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle ?? 'لوحة التحكم') ?> | قضية شيكوريل</title>
    <!-- The admin panel uses Bootstrap only: a standard, clear look is enough here (Lecture 06) -->
    <link rel="stylesheet" href="../assets/fonts/fonts.css">
    <link rel="stylesheet" href="../assets/vendor/bootstrap.rtl.min.css">
    <link rel="stylesheet" href="admin.css">
</head>
<body class="bg-light">

<?php if (!empty($_SESSION['admin_id'])): ?>
<nav class="navbar navbar-expand-md navbar-dark bg-dark">
    <div class="container">
        <a class="navbar-brand" href="index.php">🕵️ لوحة التحكم</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#admin-nav"
                aria-controls="admin-nav" aria-expanded="false" aria-label="القائمة">
            <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="admin-nav">
            <ul class="navbar-nav me-auto">
                <li class="nav-item"><a class="nav-link" href="index.php">الرئيسية</a></li>
                <li class="nav-item"><a class="nav-link" href="questions.php">أسئلة التحقيق</a></li>
                <li class="nav-item"><a class="nav-link" href="results.php">نتايج اللاعبين</a></li>
                <li class="nav-item"><a class="nav-link" href="../index.html" target="_blank">افتح اللعبة</a></li>
            </ul>
            <form action="logout.php" method="post" class="d-flex">
                <?= csrf_field() ?>
                <button class="btn btn-outline-light btn-sm" type="submit">خروج (<?= e($_SESSION['admin_name']) ?>)</button>
            </form>
        </div>
    </div>
</nav>
<?php endif; ?>

<main class="container py-4">
<?php if ($message = flash()): ?>
    <div class="alert alert-success alert-dismissible fade show" role="alert">
        <?= e($message) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="اقفل"></button>
    </div>
<?php endif; ?>
