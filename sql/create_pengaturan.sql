-- SQL untuk tabel pengaturan umum (kontak landing page)
-- Digunakan halaman /admin/pengaturan untuk mengatur alamat, no WA, email, dan jam pelayanan.
CREATE TABLE IF NOT EXISTS pengaturan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alamat VARCHAR(255) NOT NULL DEFAULT 'Balai Desa Pedawang, Kec. Karanganyar',
  no_wa VARCHAR(50) NOT NULL DEFAULT '0812-0000-0000',
  email VARCHAR(100) NOT NULL DEFAULT 'posbunda.pedawang@gmail.com',
  jam_pelayanan VARCHAR(100) NOT NULL DEFAULT 'Senin – Jumat, 08:00 – 12:00 WIB',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data awal (default) agar langsung bisa diedit di halaman Pengaturan.
-- Hanya satu baris (singleton) untuk pengaturan kontak aplikasi.
INSERT IGNORE INTO pengaturan (id, alamat, no_wa, email, jam_pelayanan) VALUES
(1, 'Balai Desa Pedawang, Kec. Karanganyar', '0812-0000-0000', 'posbunda.pedawang@gmail.com', 'Senin – Jumat, 08:00 – 12:00 WIB');
