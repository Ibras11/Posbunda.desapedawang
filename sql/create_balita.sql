-- Migrasi tambahan kolom untuk tabel balita (LiLa & Umur).
-- (Kolom juga ditambahkan otomatis oleh API bila belum ada.)

ALTER TABLE balita ADD COLUMN lila DECIMAL(6,2);
ALTER TABLE balita ADD COLUMN umur VARCHAR(50);
