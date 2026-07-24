# MovieVerse

MovieVerse adalah aplikasi katalog film berbasis React + Vite dengan dua sisi:

- User: melihat beranda, katalog film, pencarian, filter genre, detail, dan trailer.
- Admin: CRUD data film yang tersimpan di database MySQL lokal dan bisa dikelola dari phpMyAdmin.

## Menjalankan Frontend

```bash
npm install
npm run dev
```

Aplikasi akan berjalan di `http://127.0.0.1:5173`.

## Setup Database Lokal

1. Buka XAMPP, lalu nyalakan Apache dan MySQL.
2. Buka phpMyAdmin di `http://localhost/phpmyadmin`.
3. Import file `database/movieverse.sql`.
4. Cek konfigurasi database di `api/config.php`.

Default konfigurasi:

```php
$host = '127.0.0.1';
$db = 'movieverse';
$user = 'root';
$pass = '';
```

## Menjalankan API PHP

Jika PHP sudah ada di PATH:

```bash
php -S localhost:8000 -t api
```

Jika memakai XAMPP di Windows dan `php` belum terbaca di terminal:

```bash
C:\xampp\php\php.exe -S localhost:8000 -t api
```

Frontend otomatis membaca API dari `http://localhost:8000`. Jika API belum berjalan, aplikasi tetap memakai data film bawaan sebagai fallback.

## CRUD Admin

Saat membuka website, pengguna harus login terlebih dahulu.

Login admin:

```text
Username: admin
Password: 12345
```

Untuk pengguna biasa, klik `Sign Up`, isi `username` dan `password`, lalu login memakai akun tersebut.

Admin bisa masuk ke menu `Admin` untuk tambah, edit, atau hapus data film. Perubahan data akan tersimpan di tabel `movies` dan bisa dicek lewat phpMyAdmin.

Tabel `users` menyimpan akun admin dan akun user hasil sign up.
"# MovieVerse-UAS-PemrogWeb" 
"# MovieVerse-UAS-PemrogWeb" 
