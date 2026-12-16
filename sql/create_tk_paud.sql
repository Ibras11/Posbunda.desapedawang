-- Migrasi tabel tk_paud untuk modul "Data Prasekolah -> Data TK / PAUD".
-- Terpisah dari tabel balita.
-- (Tabel juga dibuat otomatis oleh API bila belum ada.)

CREATE TABLE IF NOT EXISTS tk_paud (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  nik VARCHAR(30),
  jenis_kelamin VARCHAR(10),
  tgl_lahir DATE,
  umur VARCHAR(50),
  jenjang VARCHAR(20) DEFAULT 'TK',
  nama_sekolah VARCHAR(100),
  nama_orang_tua VARCHAR(100),
  alamat TEXT,
  bb DECIMAL(6,2),
  tb DECIMAL(6,2),
  lila DECIMAL(6,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
