CREATE DATABASE IF NOT EXISTS movieverse
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE movieverse;

DROP TABLE IF EXISTS movies;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movies (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  created_by_user_id INT UNSIGNED NULL,
  name VARCHAR(160) NOT NULL,
  badge VARCHAR(60) NOT NULL DEFAULT 'New',
  image_medium TEXT NOT NULL,
  image_original TEXT NOT NULL,
  rating_average DECIMAL(3,1) NOT NULL DEFAULT 0.0,
  genres VARCHAR(255) NOT NULL,
  summary TEXT,
  trailer TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY movies_name_unique (name),
  KEY movies_created_by_user_id_index (created_by_user_id),
  CONSTRAINT movies_created_by_user_id_foreign
    FOREIGN KEY (created_by_user_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
);

INSERT INTO users (username, name, email, password, role)
VALUES
  ('admin', 'Admin MovieVerse', 'admin@movieverse.test', '12345', 'admin')
ON DUPLICATE KEY UPDATE
  password = VALUES(password),
  role = VALUES(role);

INSERT INTO movies
  (created_by_user_id, name, badge, image_medium, image_original, rating_average, genres, summary, trailer)
VALUES
  (
    (SELECT id FROM users WHERE username = 'admin' LIMIT 1),
    'Avengers',
    'Trending',
    'https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg',
    'https://image.tmdb.org/t/p/original/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg',
    8.7,
    'Action,Adventure',
    'Para pahlawan terkuat bumi harus bersatu untuk menghentikan Loki dan pasukan aliennya.',
    'https://www.youtube.com/embed/eOrNdBpGMv8'
  ),
  (
    (SELECT id FROM users WHERE username = 'admin' LIMIT 1),
    'Interstellar',
    'Top Rated',
    'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    'https://image.tmdb.org/t/p/original/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    9.0,
    'Sci-Fi,Drama',
    'Sekelompok penjelajah melakukan perjalanan melalui lubang cacing demi memastikan kelangsungan hidup manusia.',
    'https://www.youtube.com/embed/zSWdZVtXT7E'
  ),
  (
    (SELECT id FROM users WHERE username = 'admin' LIMIT 1),
    'Inception',
    'Mind Bender',
    'https://image.tmdb.org/t/p/w500/8IB2e4r4oVhHnANbnm7O3Tj6tF8.jpg',
    'https://image.tmdb.org/t/p/original/8IB2e4r4oVhHnANbnm7O3Tj6tF8.jpg',
    8.8,
    'Action,Sci-Fi',
    'Seorang pencuri ahli memasuki mimpi orang lain untuk mencuri rahasia.',
    'https://www.youtube.com/embed/YoHD9XEInc0'
  )
ON DUPLICATE KEY UPDATE name = VALUES(name);
