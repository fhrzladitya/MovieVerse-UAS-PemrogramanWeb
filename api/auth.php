<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function publicUser(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'username' => $user['username'],
        'role' => $user['role'],
    ];
}

function ensureAuthSchema(PDO $pdo): void
{
    $columns = $pdo->query('SHOW COLUMNS FROM users')->fetchAll();
    $columnNames = array_map(static fn ($column) => $column['Field'], $columns);

    if (!in_array('username', $columnNames, true)) {
        $pdo->exec("ALTER TABLE users ADD username VARCHAR(50) NULL AFTER id");
        $pdo->exec("UPDATE users SET username = SUBSTRING_INDEX(email, '@', 1) WHERE username IS NULL");
        $pdo->exec("ALTER TABLE users MODIFY username VARCHAR(50) NOT NULL");
        $pdo->exec("ALTER TABLE users ADD UNIQUE KEY users_username_unique (username)");
    }

    $statement = $pdo->prepare('SELECT id FROM users WHERE username = :username LIMIT 1');
    $statement->execute(['username' => 'admin']);

    if (!$statement->fetch()) {
        $statement = $pdo->prepare(
            'INSERT INTO users (username, name, email, password, role)
             VALUES (:username, :name, :email, :password, :role)'
        );
        $statement->execute([
            'username' => 'admin',
            'name' => 'Admin MovieVerse',
            'email' => 'admin@movieverse.test',
            'password' => '12345',
            'role' => 'admin',
        ]);
    }
}

function isPasswordMatch(string $inputPassword, string $storedPassword): bool
{
    return password_verify($inputPassword, $storedPassword)
        || hash_equals($storedPassword, $inputPassword);
}

ensureAuthSchema($pdo);

$input = readJsonInput();
$action = $input['action'] ?? '';
$username = trim((string) ($input['username'] ?? ''));
$password = trim((string) ($input['password'] ?? ''));

if ($username === '' || $password === '') {
    sendJson(422, [
        'success' => false,
        'message' => 'Username dan password wajib diisi.',
    ]);
}

if ($action === 'signup') {
    if (strlen($username) < 3 || strlen($password) < 5) {
        sendJson(422, [
            'success' => false,
            'message' => 'Username minimal 3 karakter dan password minimal 5 karakter.',
        ]);
    }

    if (strtolower($username) === 'admin') {
        sendJson(422, [
            'success' => false,
            'message' => 'Username admin sudah dipakai.',
        ]);
    }

    $statement = $pdo->prepare('SELECT id FROM users WHERE username = :username LIMIT 1');
    $statement->execute(['username' => $username]);

    if ($statement->fetch()) {
        sendJson(409, [
            'success' => false,
            'message' => 'Username sudah terdaftar.',
        ]);
    }

    $statement = $pdo->prepare(
        'INSERT INTO users (username, name, email, password, role)
         VALUES (:username, :name, :email, :password, :role)'
    );
    $statement->execute([
        'username' => $username,
        'name' => $username,
        'email' => $username . '@movieverse.local',
        'password' => password_hash($password, PASSWORD_DEFAULT),
        'role' => 'user',
    ]);

    $statement = $pdo->prepare('SELECT * FROM users WHERE id = :id');
    $statement->execute(['id' => (int) $pdo->lastInsertId()]);

    sendJson(201, [
        'success' => true,
        'message' => 'Sign up berhasil. Silakan login.',
        'data' => publicUser($statement->fetch()),
    ]);
}

if ($action === 'login') {
    $statement = $pdo->prepare('SELECT * FROM users WHERE username = :username LIMIT 1');
    $statement->execute(['username' => $username]);
    $user = $statement->fetch();

    if (!$user || !isPasswordMatch($password, (string) $user['password'])) {
        sendJson(401, [
            'success' => false,
            'message' => 'Username atau password salah.',
        ]);
    }

    sendJson(200, [
        'success' => true,
        'message' => 'Login berhasil.',
        'data' => publicUser($user),
    ]);
}

sendJson(400, [
    'success' => false,
    'message' => 'Action tidak valid.',
]);
