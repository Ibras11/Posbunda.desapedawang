# PosBunda — Landing Page & Admin Dashboard

Aplikasi web ringan (Next.js 14 + Tailwind) untuk **PosBunda**, aplikasi kesehatan balita dengan tujuan pencegahan stunting dan buku rekam Posyandu digital.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000

## Konfigurasi Database XAMPP

API CRUD menggunakan MySQL via `mysql2` dengan endpoint dinamis `GET/POST/DELETE /api/[tabel]`.

Pastikan file `.env.local` berisi:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=posbunda
```

Pastikan service MySQL XAMPP berjalan dan database `posbunda` tersedia.

## Login Admin

- URL: `/login`
- Akun admin dan petugas diverifikasi melalui database MySQL.
- Sesi login menggunakan cookie `HttpOnly` dan disimpan di tabel `posbunda_sessions`.
- Preferensi tema disimpan di tabel `posbunda_user_preferences`.

Pastikan akun admin dan petugas sudah tersedia di database sebelum login.

## Fitur Admin

- Dashboard ringkas (total balita, ibu, imunisasi, dsb)
- CRUD Data Balita, Ibu Hamil/Menyusui, Imunisasi, Pertumbuhan (Berat/Tinggi), Jadwal Posyandu
- CRUD Petugas Posyandu (nama_lengkap, profesi, no_hp, password, pos_tugas, foto_profil, status_aktif) dengan kompresi otomatis pada unggahan foto
- Laporan sederhana
- Pengaturan profil posyandu

## Modul Petugas Posyandu

Tabel `petugas_posyandu` dibuat otomatis oleh API pada permintaan pertama.
Jika ingin membuat manual, jalankan `sql/create_petugas_posyandu.sql` di phpMyAdmin.
Foto profil dikompres di sisi klien (maks. 800px, JPEG 70%) lalu disimpan sebagai file di `public/uploads` dan path-nya disimpan di kolom `foto_profil`.
