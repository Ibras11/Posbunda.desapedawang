-- Migrasi tabel lansia untuk modul "Data Lansia" (usia > 50 tahun + cek lab).
-- (Tabel & kolom juga dibuat otomatis oleh API bila belum ada.)

CREATE TABLE IF NOT EXISTS lansia (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100),
  usia INT,
  bb DECIMAL(6,2),
  tb DECIMAL(6,2),
  lp DECIMAL(6,2),
  tensi VARCHAR(20),
  gula_darah DECIMAL(6,2),
  asam_urat DECIMAL(6,2),
  kolesterol DECIMAL(6,2),
  alamat TEXT,
  petugas_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
