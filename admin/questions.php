<?php
// questions.php - READ + DELETE for questions (each question = one case-file card + its clue)
require __DIR__ . '/auth.php';
require_login();

// DELETE (POST only, with CSRF token and a JavaScript confirm in admin.js)
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete_id'])) {
    check_csrf();
    $stmt = $pdo->prepare('DELETE FROM questions WHERE id = ?');
    $stmt->execute([(int) $_POST['delete_id']]);
    flash('السؤال اتمسح.');
    header('Location: questions.php');   // Post/Redirect/Get: refresh won't delete twice
    exit;
}

// LEFT JOIN so we can show the clue name instead of a number (NULL = he tells the truth)
$questions = $pdo->query(
    'SELECT q.id, q.suspect_name, q.statement, q.is_lie, q.points, q.is_active, c.title AS clue_title
     FROM questions q
     LEFT JOIN clues c ON c.id = q.correct_clue_id
     ORDER BY q.sort_order, q.id'
)->fetchAll();

$pageTitle = 'أسئلة التحقيق';
require __DIR__ . '/partials/header.php';
?>
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <h1 class="h3 m-0">أسئلة التحقيق</h1>
    <a class="btn btn-dark" href="question_form.php">+ سؤال جديد</a>
</div>

<div class="table-responsive">
    <table class="table table-hover bg-white align-middle">
        <thead class="table-dark">
            <tr>
                <th scope="col">#</th>
                <th scope="col">المتهم</th>
                <th scope="col">روايته</th>
                <th scope="col">الإجابة الصح</th>
                <th scope="col">النقط</th>
                <th scope="col">الحالة</th>
                <th scope="col">تحكم</th>
            </tr>
        </thead>
        <tbody>
        <?php foreach ($questions as $q): ?>
            <tr>
                <td><?= e($q['id']) ?></td>
                <td><?= e($q['suspect_name']) ?></td>
                <td><?= e($q['statement']) ?></td>
                <td><?= $q['is_lie'] ? 'اعتراض بـ: ' . e($q['clue_title']) : 'بيقول الصدق' ?></td>
                <td><?= e($q['points']) ?></td>
                <td>
                    <?php if ($q['is_active']): ?>
                        <span class="badge text-bg-success">ظاهر</span>
                    <?php else: ?>
                        <span class="badge text-bg-secondary">مخفي</span>
                    <?php endif; ?>
                </td>
                <td class="text-nowrap">
                    <a class="btn btn-sm btn-outline-dark" href="question_form.php?id=<?= e($q['id']) ?>">تعديل</a>
                    <form method="post" class="d-inline" data-confirm="متأكد إنك عايز تمسح السؤال ده؟">
                        <?= csrf_field() ?>
                        <input type="hidden" name="delete_id" value="<?= e($q['id']) ?>">
                        <button class="btn btn-sm btn-outline-danger" type="submit">مسح</button>
                    </form>
                </td>
            </tr>
        <?php endforeach; ?>
        </tbody>
    </table>
</div>
<?php require __DIR__ . '/partials/footer.php'; ?>
