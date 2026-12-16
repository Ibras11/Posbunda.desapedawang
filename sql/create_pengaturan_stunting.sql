-- SQL untuk tabel pengaturan stunting (patokan WHO)
CREATE TABLE IF NOT EXISTS pengaturan_stunting (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(50) UNIQUE,
  nama_aturan VARCHAR(100) NOT NULL,
  sumber VARCHAR(50) DEFAULT 'WHO',
  jenis VARCHAR(30) DEFAULT 'tb_u',
  usia_bulan_mulai INT DEFAULT 0,
  usia_bulan_akhir INT DEFAULT 60,
  jenis_kelamin ENUM('L','P','ALL') DEFAULT 'ALL',
  nilai_sd_m3 DECIMAL(6,2),
  nilai_sd_m2 DECIMAL(6,2),
  nilai_sd_m1 DECIMAL(6,2),
  nilai_sd0 DECIMAL(6,2),
  nilai_sd1 DECIMAL(6,2),
  nilai_sd2 DECIMAL(6,2),
  nilai_sd3 DECIMAL(6,2),
  keterangan TEXT,
  aktif TINYINT(1) DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- WHO Child Growth Standards (2006) - TB/U Laki-laki
INSERT IGNORE INTO pengaturan_stunting (kode,nama_aturan,sumber,jenis,usia_bulan_mulai,usia_bulan_akhir,jenis_kelamin,nilai_sd_m3,nilai_sd_m2,nilai_sd_m1,nilai_sd0,nilai_sd1,nilai_sd2,nilai_sd3,keterangan) VALUES
('WHO_TBU_L_0','TB/U Laki-laki 0 bulan','WHO','tb_u',0,0,'L',44.2,46.1,48.0,49.9,51.8,53.7,55.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_1','TB/U Laki-laki 1 bulan','WHO','tb_u',1,1,'L',48.9,50.8,52.8,54.7,56.7,58.6,60.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_2','TB/U Laki-laki 2 bulan','WHO','tb_u',2,2,'L',52.4,54.4,56.4,58.4,60.4,62.4,64.4,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_3','TB/U Laki-laki 3 bulan','WHO','tb_u',3,3,'L',55.3,57.3,59.3,61.4,63.5,65.5,67.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_4','TB/U Laki-laki 4 bulan','WHO','tb_u',4,4,'L',57.6,59.7,61.8,63.9,66.0,68.0,70.1,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_5','TB/U Laki-laki 5 bulan','WHO','tb_u',5,5,'L',59.6,61.7,63.8,66.0,68.1,70.2,72.2,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_6','TB/U Laki-laki 6 bulan','WHO','tb_u',6,6,'L',61.2,63.3,65.5,67.6,69.8,71.9,74.0,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_12','TB/U Laki-laki 12 bulan','WHO','tb_u',12,12,'L',68.6,71.0,73.4,75.7,78.1,80.5,82.9,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_18','TB/U Laki-laki 18 bulan','WHO','tb_u',18,18,'L',74.3,76.9,79.4,82.0,84.5,87.1,89.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_24','TB/U Laki-laki 24 bulan','WHO','tb_u',24,24,'L',78.9,81.7,84.4,87.1,89.8,92.5,95.2,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_36','TB/U Laki-laki 36 bulan','WHO','tb_u',36,36,'L',85.7,88.7,91.7,94.7,97.7,100.7,103.7,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_48','TB/U Laki-laki 48 bulan','WHO','tb_u',48,48,'L',91.7,94.9,98.1,101.3,104.5,107.7,110.9,'WHO Child Growth Standards 2006'),
('WHO_TBU_L_60','TB/U Laki-laki 60 bulan','WHO','tb_u',60,60,'L',97.4,100.7,104.0,107.3,110.6,113.9,117.2,'WHO Child Growth Standards 2006');

-- WHO Child Growth Standards (2006) - TB/U Perempuan
INSERT IGNORE INTO pengaturan_stunting (kode,nama_aturan,sumber,jenis,usia_bulan_mulai,usia_bulan_akhir,jenis_kelamin,nilai_sd_m3,nilai_sd_m2,nilai_sd_m1,nilai_sd0,nilai_sd1,nilai_sd2,nilai_sd3,keterangan) VALUES
('WHO_TBU_P_0','TB/U Perempuan 0 bulan','WHO','tb_u',0,0,'P',43.6,45.4,47.3,49.1,51.0,52.9,54.7,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_1','TB/U Perempuan 1 bulan','WHO','tb_u',1,1,'P',47.8,49.8,51.7,53.7,55.6,57.6,59.5,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_2','TB/U Perempuan 2 bulan','WHO','tb_u',2,2,'P',51.0,53.0,55.0,57.1,59.1,61.1,63.2,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_3','TB/U Perempuan 3 bulan','WHO','tb_u',3,3,'P',53.5,55.6,57.7,59.8,61.9,64.0,66.1,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_4','TB/U Perempuan 4 bulan','WHO','tb_u',4,4,'P',55.6,57.8,59.9,62.1,64.2,66.4,68.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_5','TB/U Perempuan 5 bulan','WHO','tb_u',5,5,'P',57.4,59.6,61.8,64.0,66.2,68.4,70.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_6','TB/U Perempuan 6 bulan','WHO','tb_u',6,6,'P',58.9,61.2,63.5,65.7,68.0,70.3,72.5,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_12','TB/U Perempuan 12 bulan','WHO','tb_u',12,12,'P',66.8,68.9,71.0,73.1,75.2,77.3,79.4,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_18','TB/U Perempuan 18 bulan','WHO','tb_u',18,18,'P',72.5,74.9,77.2,79.6,81.9,84.3,86.6,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_24','TB/U Perempuan 24 bulan','WHO','tb_u',24,24,'P',77.5,80.0,82.5,85.0,87.5,90.0,92.5,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_36','TB/U Perempuan 36 bulan','WHO','tb_u',36,36,'P',85.0,88.0,90.9,93.9,96.9,99.9,102.9,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_48','TB/U Perempuan 48 bulan','WHO','tb_u',48,48,'P',91.2,94.4,97.6,100.8,104.0,107.2,110.4,'WHO Child Growth Standards 2006'),
('WHO_TBU_P_60','TB/U Perempuan 60 bulan','WHO','tb_u',60,60,'P',97.0,100.3,103.6,106.9,110.2,113.5,116.8,'WHO Child Growth Standards 2006');
