-- Migrasi tabel remaja untuk modul "Data Remaja".
-- (Tabel & kolom juga dibuat otomatis oleh API bila belum ada.)

CREATE TABLE IF NOT EXISTS remaja (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100),
  nik VARCHAR(30),
  jenis_kelamin VARCHAR(10),
  tgl_lahir DATE,
  usia INT,
  tb DECIMAL(6,2),
  bb DECIMAL(6,2),
  tensi VARCHAR(20),
  lp DECIMAL(6,2),
  lla DECIMAL(6,2),
  tb_u VARCHAR(50),
  tbc VARCHAR(30),
  alamat TEXT,
  keterangan TEXT,
  petugas_id INT,
  dipindahkan_ke VARCHAR(30) NULL,
  dipindahkan_pada TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
