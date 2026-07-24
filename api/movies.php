<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function ensureMoviesRelation(PDO $pdo): void
{
    $columns = $pdo->query('SHOW COLUMNS FROM movies')->fetchAll();
    $columnNames = array_map(static fn ($column) => $column['Field'], $columns);

    if (!in_array('created_by_user_id', $columnNames, true)) {
        $pdo->exec('ALTER TABLE movies ADD created_by_user_id INT UNSIGNED NULL AFTER id');
        $pdo->exec('ALTER TABLE movies ADD KEY movies_created_by_user_id_index (created_by_user_id)');
    }

    $statement = $pdo->prepare(
        "SELECT CONSTRAINT_NAME
         FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'movies'
           AND COLUMN_NAME = 'created_by_user_id'
           AND REFERENCED_TABLE_NAME = 'users'
         LIMIT 1"
    );
    $statement->execute();

    if (!$statement->fetch()) {
        $pdo->exec(
            'ALTER TABLE movies
             ADD CONSTRAINT movies_created_by_user_id_foreign
             FOREIGN KEY (created_by_user_id) REFERENCES users(id)
             ON DELETE SET NULL
             ON UPDATE CASCADE'
        );
    }
}

function firstAdminId(PDO $pdo): ?int
{
    $statement = $pdo->prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
    $statement->execute();
    $admin = $statement->fetch();

    return $admin ? (int) $admin['id'] : null;
}

function movieFromRow(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'created_by_user_id' => isset($row['created_by_user_id']) ? (int) $row['created_by_user_id'] : null,
        'name' => $row['name'],
        'badge' => $row['badge'],
        'image_medium' => $row['image_medium'],
        'image_original' => $row['image_original'],
        'rating_average' => (float) $row['rating_average'],
        'genres' => array_values(array_filter(array_map('trim', explode(',', $row['genres'])))),
        'summary' => $row['summary'],
        'trailer' => $row['trailer'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}

function validateMovie(array $input): array
{
    $required = ['name', 'badge', 'image_medium', 'image_original', 'rating_average', 'genres'];

    foreach ($required as $field) {
        if (!isset($input[$field]) || trim((string) $input[$field]) === '') {
            sendJson(422, [
                'success' => false,
                'message' => "Field $field wajib diisi.",
            ]);
        }
    }

    $rating = (float) $input['rating_average'];
    if ($rating < 0 || $rating > 10) {
        sendJson(422, [
            'success' => false,
            'message' => 'Rating harus berada di antara 0 sampai 10.',
        ]);
    }

    return [
        'name' => trim((string) $input['name']),
        'badge' => trim((string) $input['badge']),
        'image_medium' => trim((string) $input['image_medium']),
        'image_original' => trim((string) $input['image_original']),
        'rating_average' => $rating,
        'genres' => trim((string) $input['genres']),
        'summary' => trim((string) ($input['summary'] ?? '')),
        'trailer' => trim((string) ($input['trailer'] ?? '')),
    ];
}

ensureMoviesRelation($pdo);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $statement = $pdo->query('SELECT * FROM movies ORDER BY id DESC');
    $movies = array_map('movieFromRow', $statement->fetchAll());

    sendJson(200, [
        'success' => true,
        'data' => $movies,
    ]);
}

if ($method === 'POST') {
    $input = readJsonInput();
    $movie = validateMovie($input);
    $movie['created_by_user_id'] = isset($input['created_by_user_id'])
        ? (int) $input['created_by_user_id']
        : firstAdminId($pdo);

    $statement = $pdo->prepare(
        'INSERT INTO movies (created_by_user_id, name, badge, image_medium, image_original, rating_average, genres, summary, trailer)
         VALUES (:created_by_user_id, :name, :badge, :image_medium, :image_original, :rating_average, :genres, :summary, :trailer)'
    );
    $statement->execute($movie);

    $id = (int) $pdo->lastInsertId();
    $statement = $pdo->prepare('SELECT * FROM movies WHERE id = :id');
    $statement->execute(['id' => $id]);

    sendJson(201, [
        'success' => true,
        'message' => 'Film berhasil ditambahkan.',
        'data' => movieFromRow($statement->fetch()),
    ]);
}

if ($method === 'PUT') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        sendJson(400, ['success' => false, 'message' => 'ID film tidak valid.']);
    }

    $movie = validateMovie(readJsonInput());
    $movie['id'] = $id;

    $statement = $pdo->prepare(
        'UPDATE movies
         SET name = :name,
             badge = :badge,
             image_medium = :image_medium,
             image_original = :image_original,
             rating_average = :rating_average,
             genres = :genres,
             summary = :summary,
             trailer = :trailer
         WHERE id = :id'
    );
    $statement->execute($movie);

    $statement = $pdo->prepare('SELECT * FROM movies WHERE id = :id');
    $statement->execute(['id' => $id]);
    $row = $statement->fetch();

    if (!$row) {
        sendJson(404, ['success' => false, 'message' => 'Film tidak ditemukan.']);
    }

    sendJson(200, [
        'success' => true,
        'message' => 'Film berhasil diperbarui.',
        'data' => movieFromRow($row),
    ]);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        sendJson(400, ['success' => false, 'message' => 'ID film tidak valid.']);
    }

    $statement = $pdo->prepare('DELETE FROM movies WHERE id = :id');
    $statement->execute(['id' => $id]);

    sendJson(200, [
        'success' => true,
        'message' => 'Film berhasil dihapus.',
    ]);
}

sendJson(405, [
    'success' => false,
    'message' => 'Method tidak didukung.',
]);
