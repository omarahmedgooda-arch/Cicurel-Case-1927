<?php
// index.php - admin dashboard: a few numbers + the latest results
require __DIR__ . '/auth.php';
require_login();

$stats = [
    'الأسئلة'          => $pdo->query('SELECT COUNT(*) FROM questions')->fetchColumn(),
    'الأدلة'           => $pdo->query('SELECT COUNT(*) FROM clues')->fetchColumn(),
    'لعبات خلصت'       => $pdo->query('SELECT COUNT(*) FROM results')->fetchColumn(),
    'متوسط السكور'     => round((float) $pdo->query('SELECT AVG(score) FROM results')->fetchColumn()),
];

$latest = $pdo->query('SELECT score, rank_title, accused, created_at FROM results ORDER BY created_at DESC LIMIT 5')->fetchAll();

// Which suspect players accuse most (a small GROUP BY example)
$accusations = $pdo->query('SELECT accused, COUNT(*) AS total FROM results GROUP BY accused ORDER BY total DESC')->fetchAll();

$pageTitle = 'الرئيسية';
require __DIR__ . '/partials/header.php';
?>
<h1 class="h3 mb-4">لوحة التحكم</h1>

<div class="row g-3 mb-4">
    <?php foreach ($stats as $label => $value): ?>
        <div class="col-6 col-lg-3">
            <div class="card stat-card text-center shadow-sm">
                <div class="card-body">
                    <p class="display-6 mb-0"><?= e($value) ?></p>
                    <p class="text-muted mb-0"><?= e($label) ?></p>
                </div>
            </div>
        </div>
    <?php endforeach; ?>
</div>

<div class="row g-4">
    <section class="col-12 col-lg-8">
        <h2 class="h5">آخر النتايج</h2>
        <div class="table-responsive">
            <table class="table table-striped bg-white">
                <thead><tr><th>السكور</th><th>الرتبة</th><th>اتهم</th><th>التاريخ</th></tr></thead>
                <tbody>
                <?php foreach ($latest as $row): ?>
                    <tr>
                        <td><?= e($row['score']) ?></td>
                        <td><?= e($row['rank_title']) ?></td>
                        <td><?= e($row['accused']) ?></td>
                        <td><?= e($row['created_at']) ?></td>
                    </tr>
                <?php endforeach; ?>
                <?php if (!$latest): ?>
                    <tr><td colspan="4" class="text-muted">مفيش نتايج لسه.</td></tr>
                <?php endif; ?>
                </tbody>
            </table>
        </div>
    </section>

    <section class="col-12 col-lg-4">
        <h2 class="h5">اللاعبين بيتهموا مين؟</h2>
        <ul class="list-group">
            <?php foreach ($accusations as $row): ?>
                <li class="list-group-item d-flex justify-content-between">
                    <span><?= e($row['accused']) ?></span>
                    <span class="badge text-bg-dark"><?= e($row['total']) ?></span>
                </li>
            <?php endforeach; ?>
        </ul>
    </section>
</div>
<?php require __DIR__ . '/partials/footer.php'; ?>
