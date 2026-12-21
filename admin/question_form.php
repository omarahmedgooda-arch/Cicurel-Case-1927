<?php
// question_form.php - CREATE (no id) and UPDATE (?id=5) in one page
// One "question" = one suspect in the interrogation room + the one thing he claims.
require __DIR__ . '/auth.php';
require_login();

$id = isset($_GET['id']) ? (int) $_GET['id'] : null;
$errors = [];

// Empty question used for "new"
$question = [
    'suspect_code' => '', 'suspect_name' => '', 'statement' => '', 'statement_voice' => '',
    'is_lie' => 1, 'correct_clue_id' => '', 'reply_text' => '', 'reply_voice' => '',
    'reward_clue_id' => '', 'points' => 25, 'sort_order' => 0, 'is_active' => 1,
];

// Editing: load the saved question
if ($id) {
    $stmt = $pdo->prepare('SELECT * FROM questions WHERE id = ?');
    $stmt->execute([$id]);
    $question = $stmt->fetch();
    if (!$question) {
        http_response_code(404);
        exit('Question not found');
    }
}

// The clues fill the two drop-down lists
$clues = $pdo->query('SELECT id, title FROM clues ORDER BY sort_order')->fetchAll();
$clueIds = array_column($clues, 'id');

// The 3D people the game can bring into the room (js/game/people.js)
const SUSPECTS = ['moramarco', 'christo', 'jacoel', 'bishara', 'dagaro'];

// "" from a <select> means "no clue" -> NULL in MySQL
function clue_or_null(string $value): ?int
{
    return $value === '' ? null : (int) $value;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();

    // 1) read and clean the form
    $textFields = ['suspect_name', 'statement', 'reply_text'];
    foreach ($textFields as $field) {
        $question[$field] = trim($_POST[$field] ?? '');
    }
    $question['suspect_code'] = $_POST['suspect_code'] ?? '';
    $question['statement_voice'] = trim($_POST['statement_voice'] ?? '') ?: null;
    $question['reply_voice'] = trim($_POST['reply_voice'] ?? '') ?: null;
    $question['is_lie'] = isset($_POST['is_lie']) ? 1 : 0;
    $question['correct_clue_id'] = $question['is_lie'] ? clue_or_null($_POST['correct_clue_id'] ?? '') : null;
    $question['reward_clue_id'] = clue_or_null($_POST['reward_clue_id'] ?? '');
    $question['points'] = (int) ($_POST['points'] ?? 25);
    $question['sort_order'] = (int) ($_POST['sort_order'] ?? 0);
    $question['is_active'] = isset($_POST['is_active']) ? 1 : 0;

    // 2) validate on the server (the browser checks can be skipped)
    foreach ($textFields as $field) {
        if ($question[$field] === '') {
            $errors[] = "الخانة ($field) فاضية.";
        }
    }
    if (!in_array($question['suspect_code'], SUSPECTS, true)) {
        $errors[] = 'اختار شخصية صحيحة.';
    }
    if ($question['is_lie'] && !in_array($question['correct_clue_id'], $clueIds)) {
        $errors[] = 'لو بيكدب، لازم تختار الدليل اللي بيكدّبه.';
    }
    if ($question['reward_clue_id'] !== null && !in_array($question['reward_clue_id'], $clueIds)) {
        $errors[] = 'الدليل الجديد مش موجود.';
    }
    foreach (['statement_voice', 'reply_voice'] as $field) {
        // a voice id is a file name: only small letters, numbers and _
        if ($question[$field] !== null && !preg_match('/^[a-z0-9_]{1,40}$/', $question[$field])) {
            $errors[] = 'اسم ملف الصوت حروف إنجليزي صغيرة وأرقام و _ بس.';
        }
    }
    if ($question['points'] < 0 || $question['points'] > 100) {
        $errors[] = 'النقط من 0 لـ 100.';
    }

    // 3) save with a prepared statement (named placeholders)
    if (!$errors) {
        $columns = ['suspect_code', 'suspect_name', 'statement', 'statement_voice', 'is_lie', 'correct_clue_id',
                    'reply_text', 'reply_voice', 'reward_clue_id', 'points', 'sort_order', 'is_active'];
        $data = [];
        foreach ($columns as $column) {
            $data[$column] = $question[$column];
        }

        if ($id) {
            $sql = 'UPDATE questions SET suspect_code = :suspect_code, suspect_name = :suspect_name,
                        statement = :statement, statement_voice = :statement_voice,
                        is_lie = :is_lie, correct_clue_id = :correct_clue_id,
                        reply_text = :reply_text, reply_voice = :reply_voice, reward_clue_id = :reward_clue_id,
                        points = :points, sort_order = :sort_order, is_active = :is_active
                    WHERE id = :id';
            $data['id'] = $id;
            flash('السؤال اتعدّل.');
        } else {
            $sql = 'INSERT INTO questions (suspect_code, suspect_name, statement, statement_voice, is_lie,
                        correct_clue_id, reply_text, reply_voice, reward_clue_id, points, sort_order, is_active)
                    VALUES (:suspect_code, :suspect_name, :statement, :statement_voice, :is_lie,
                        :correct_clue_id, :reply_text, :reply_voice, :reward_clue_id, :points, :sort_order, :is_active)';
            flash('السؤال اتضاف.');
        }
        $pdo->prepare($sql)->execute($data);
        header('Location: questions.php');
        exit;
    }
}

$pageTitle = $id ? 'تعديل سؤال' : 'سؤال جديد';
require __DIR__ . '/partials/header.php';

// small helpers to keep the form short
function text_input(string $name, string $label, $value, int $max = 255, bool $required = true): void
{
    echo '<div class="col-12 col-md-6">';
    echo '<label class="form-label" for="' . e($name) . '">' . e($label) . '</label>';
    echo '<input class="form-control" id="' . e($name) . '" name="' . e($name) . '"' . ($required ? ' required' : '')
        . ' maxlength="' . $max . '" value="' . e($value ?? '') . '">';
    echo '<div class="invalid-feedback">الخانة دي مطلوبة.</div>';
    echo '</div>';
}

function clue_select(string $name, string $label, array $clues, $selected, string $emptyLabel): void
{
    echo '<div class="col-12 col-md-6">';
    echo '<label class="form-label" for="' . e($name) . '">' . e($label) . '</label>';
    echo '<select class="form-select" id="' . e($name) . '" name="' . e($name) . '">';
    echo '<option value="">' . e($emptyLabel) . '</option>';
    foreach ($clues as $clue) {
        $isSelected = $clue['id'] == $selected ? ' selected' : '';
        echo '<option value="' . e($clue['id']) . '"' . $isSelected . '>' . e($clue['title']) . '</option>';
    }
    echo '</select>';
    echo '<div class="invalid-feedback">اختار الدليل.</div>';
    echo '</div>';
}
?>
<h1 class="h3 mb-3"><?= e($pageTitle) ?></h1>

<?php if ($errors): ?>
    <div class="alert alert-danger" role="alert">
        <ul class="mb-0">
            <?php foreach ($errors as $error): ?><li><?= e($error) ?></li><?php endforeach; ?>
        </ul>
    </div>
<?php endif; ?>

<form method="post" id="question-form" class="needs-validation card card-body shadow-sm" novalidate>
    <?= csrf_field() ?>

    <fieldset class="row g-3 mb-4">
        <legend class="h5">المتهم وكلامه</legend>
        <div class="col-12 col-md-6">
            <label class="form-label" for="suspect_code">الشخصية (3D)</label>
            <select class="form-select" id="suspect_code" name="suspect_code" required>
                <option value="">اختار...</option>
                <?php foreach (SUSPECTS as $code): ?>
                    <option value="<?= e($code) ?>" <?= $code === $question['suspect_code'] ? 'selected' : '' ?>><?= e($code) ?></option>
                <?php endforeach; ?>
            </select>
            <div class="invalid-feedback">اختار شخصية.</div>
        </div>
        <?php text_input('suspect_name', 'الاسم اللي بيظهر', $question['suspect_name'], 100); ?>
        <?php text_input('statement', 'روايته (جملة واحدة)', $question['statement']); ?>
        <?php text_input('statement_voice', 'ملف صوت الرواية (اختياري)', $question['statement_voice'], 40, false); ?>
    </fieldset>

    <fieldset class="row g-3 mb-4">
        <legend class="h5">الإجابة الصح</legend>
        <div class="col-12">
            <div class="form-check form-switch">
                <input class="form-check-input" type="checkbox" role="switch" id="is_lie" name="is_lie" <?= $question['is_lie'] ? 'checked' : '' ?>>
                <label class="form-check-label" for="is_lie">بيكدب (لو مش متعلّمة: الصح إن المحقق يصدّقه)</label>
            </div>
        </div>
        <?php clue_select('correct_clue_id', 'الدليل اللي بيكدّبه', $clues, $question['correct_clue_id'], 'اختار...'); ?>
        <?php text_input('reply_text', 'رده بعد الإجابة الصح', $question['reply_text']); ?>
        <?php text_input('reply_voice', 'ملف صوت الرد (اختياري)', $question['reply_voice'], 40, false); ?>
        <?php clue_select('reward_clue_id', 'دليل جديد بيكسبه اللاعب (اختياري)', $clues, $question['reward_clue_id'], 'ولا حاجة'); ?>
    </fieldset>

    <fieldset class="row g-3 mb-4">
        <legend class="h5">إعدادات</legend>
        <div class="col-6 col-md-2">
            <label class="form-label" for="points">النقط</label>
            <input class="form-control" type="number" id="points" name="points" min="0" max="100" required value="<?= e($question['points']) ?>">
            <div class="invalid-feedback">من 0 لـ 100.</div>
        </div>
        <div class="col-6 col-md-2">
            <label class="form-label" for="sort_order">الترتيب</label>
            <input class="form-control" type="number" id="sort_order" name="sort_order" value="<?= e($question['sort_order']) ?>">
        </div>
        <div class="col-12 col-md-4 d-flex align-items-end">
            <div class="form-check form-switch">
                <input class="form-check-input" type="checkbox" role="switch" id="is_active" name="is_active" <?= $question['is_active'] ? 'checked' : '' ?>>
                <label class="form-check-label" for="is_active">ظاهر في اللعبة</label>
            </div>
        </div>
    </fieldset>

    <div class="d-flex gap-2">
        <button class="btn btn-dark" type="submit">حفظ</button>
        <a class="btn btn-outline-secondary" href="questions.php">إلغاء</a>
    </div>
</form>
<?php require __DIR__ . '/partials/footer.php'; ?>
