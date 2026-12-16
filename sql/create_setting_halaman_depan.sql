-- SQL untuk tabel setting halaman depan (landing page)
-- Digunakan halaman /admin/pengaturan (Setting Halaman Depan) untuk mengatur
-- data yang ditampilkan di halaman landing page: kepengurusan posyandu dan
-- kontak darurat bidan desa.
CREATE TABLE IF NOT EXISTS setting_halaman_depan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipe ENUM('kepengurusan','kontak_darurat') NOT NULL,
  jabatan ENUM('ketua','sekretaris','bidan_desa') NULL,
  nama VARCHAR(100) NULL,
  kontak_nama VARCHAR(100) NULL,
  kontak_hp VARCHAR(30) NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data awal default: 3 jabatan kepengurusan posyandu (hanya nama yang diisi admin).
INSERT IGNORE INTO setting_halaman_depan (id, tipe, jabatan, nama) VALUES
(1, 'kepengurusan', 'ketua', ''),
(2, 'kepengurusan', 'sekretaris', ''),
(3, 'kepengurusan', 'bidan_desa', '');
