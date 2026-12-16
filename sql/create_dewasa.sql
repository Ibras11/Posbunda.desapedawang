-- Migrasi tabel dewasa untuk modul "Data Dewasa" (usia > 18 tahun).
-- (Tabel juga dibuat otomatis oleh API bila belum ada.)

CREATE TABLE IF NOT EXISTS dewasa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  nik VARCHAR(30),
  usia INT,
  jenis_kelamin VARCHAR(10),
  tgl_lahir DATE,
  bb DECIMAL(6,2),
  tb DECIMAL(6,2),
  lp DECIMAL(6,2),
  tensi VARCHAR(20),
  gula_darah DECIMAL(6,2),
  asam_urat DECIMAL(6,2),
  kolesterol DECIMAL(6,2),
  tbc VARCHAR(30),
  alamat TEXT,
  lila DECIMAL(6,2),
  keterangan TEXT,
  petugas_id INT,
  dipindahkan_ke VARCHAR(30) NULL,
  dipindahkan_pada TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
