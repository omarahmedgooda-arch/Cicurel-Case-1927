<?php
// results.php - READ + DELETE for saved game results
require __DIR__ . '/auth.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete_id'])) {
    check_csrf();
    $stmt = $pdo->prepare('DELETE FROM results WHERE id = ?');
    $stmt->execute([(int) $_POST['delete_id']]);
    flash('النتيجة اتمسحت.');
    header('Location: results.php');
    exit;
}

$results = $pdo->query('SELECT * FROM results ORDER BY created_at DESC')->fetchAll();

$pageTitle = 'نتايج اللاعبين';
require __DIR__ . '/partials/header.php';
?>
<h1 class="h3 mb-3">نتايج اللاعبين</h1>
<div class="table-responsive">
    <table class="table table-striped bg-white">
        <thead class="table-dark">
            <tr><th>#</th><th>السكور</th><th>الصح</th><th>الوقت الباقي</th><th>الرتبة</th><th>اتهم</th><th>التاريخ</th><th></th></tr>
        </thead>
        <tbody>
        <?php foreach ($results as $r): ?>
            <tr>
                <td><?= e($r['id']) ?></td>
                <td><?= e($r['score']) ?></td>
                <td><?= e($r['correct_answers']) ?> من <?= e($r['total_questions']) ?></td>
                <td><?= e(gmdate('i:s', $r['time_left_seconds'])) ?></td>
                <td><?= e($r['rank_title']) ?></td>
                <td><?= e($r['accused']) ?></td>
                <td><?= e($r['created_at']) ?></td>
                <td>
                    <form method="post" data-confirm="تمسح النتيجة دي؟">
                        <?= csrf_field() ?>
                        <input type="hidden" name="delete_id" value="<?= e($r['id']) ?>">
                        <button class="btn btn-sm btn-outline-danger" type="submit">مسح</button>
                    </form>
                </td>
            </tr>
        <?php endforeach; ?>
        </tbody>
    </table>
</div>
<?php require __DIR__ . '/partials/footer.php'; ?>
