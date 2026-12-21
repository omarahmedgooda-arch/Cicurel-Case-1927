<?php
// login.php - admin sign in (password_verify against the hash saved in MySQL)
require __DIR__ . '/auth.php';

if (!empty($_SESSION['admin_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';
$username = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';

    $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = ?');
    $stmt->execute([$username]);
    $admin = $stmt->fetch();

    // Same message for "no such user" and "wrong password": we don't tell attackers which one
    if ($admin && password_verify($password, $admin['password_hash'])) {
        session_regenerate_id(true);   // new session id after login (stops session fixation)
        $_SESSION['admin_id'] = $admin['id'];
        $_SESSION['admin_name'] = $admin['username'];
        header('Location: index.php');
        exit;
    }
    $error = 'اسم المستخدم أو كلمة السر غلط.';
}

$pageTitle = 'تسجيل الدخول';
require __DIR__ . '/partials/header.php';
?>
<div class="row justify-content-center">
    <div class="col-12 col-sm-9 col-md-6 col-lg-4">
        <div class="card shadow-sm mt-5">
            <div class="card-body p-4">
                <h1 class="h3 mb-4 text-center">🕵️ دخول الأدمن</h1>

                <?php if ($error): ?>
                    <div class="alert alert-danger" role="alert"><?= e($error) ?></div>
                <?php endif; ?>

                <form method="post" class="needs-validation" novalidate>
                    <?= csrf_field() ?>
                    <div class="mb-3">
                        <label for="username" class="form-label">اسم المستخدم</label>
                        <input id="username" name="username" class="form-control" required maxlength="50"
                               autocomplete="username" value="<?= e($username) ?>">
                        <div class="invalid-feedback">اكتب اسم المستخدم.</div>
                    </div>
                    <div class="mb-4">
                        <label for="password" class="form-label">كلمة السر</label>
                        <input id="password" name="password" type="password" class="form-control" required
                               minlength="6" autocomplete="current-password">
                        <div class="invalid-feedback">كلمة السر 6 حروف على الأقل.</div>
                    </div>
                    <button class="btn btn-dark w-100" type="submit">دخول</button>
                </form>
            </div>
        </div>
        <p class="text-center mt-3"><a href="../index.html">رجوع للعبة</a></p>
    </div>
</div>
<?php require __DIR__ . '/partials/footer.php'; ?>
