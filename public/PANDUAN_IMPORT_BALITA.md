# 📋 PANDUAN IMPORT DATA BALITA

## Format Excel Template

Gunakan template file: **`template-balita.xlsx`**

### Kolom yang Harus Diisi

| No | Nama Kolom | Deskripsi | Format | Contoh | Wajib? |
|----|-----------|-----------|--------|--------|--------|
| 1 | **Nama Balita** | Nama lengkap anak balita | Text | Budi Santoso | ✅ YA |
| 2 | **Jenis Kelamin** | Kelamin anak | Lihat tabel di bawah | L / Laki-laki / 1 | ✅ YA |
| 3 | **Tanggal Lahir (YYYY-MM-DD)** | Tanggal lahir | YYYY-MM-DD | 2022-05-15 | ✅ YA |
| 4 | **NIK** | Nomor Identitas Anak | Text (16 digit) | 1234567890123456 | ❌ OPSIONAL |
| 5 | **Nama Orang Tua** | Nama orang tua/wali | Text | Ani Suryanti | ❌ OPSIONAL* |
| 6 | **Alamat** | Alamat tempat tinggal | Text | Jl. Merdeka No. 10 | ❌ OPSIONAL |

*Jika diisi, nama harus sesuai dengan nama yang terdaftar di sistem akun mobile.

---

## 📝 Format Kolom "Jenis Kelamin" (PENTING!)

**Kolom ini SANGAT PENTING** dan sering menjadi penyebab data tidak masuk. 

Anda bisa menggunakan SALAH SATU format berikut:

### Format yang DITERIMA:

| Format | Contoh | Hasil |
|--------|--------|-------|
| **Kode Angka** | `1` | ✅ Laki-laki |
| | `2` | ✅ Perempuan |
| **Huruf Singkat** | `L` | ✅ Laki-laki |
| | `F` | ✅ Perempuan |
| | `P` | ✅ Perempuan |
| **Kata Lengkap** | `Laki-laki` | ✅ Laki-laki |
| | `laki-laki` | ✅ Laki-laki |
| | `Laki` | ✅ Laki-laki |
| | `Male` | ✅ Laki-laki |
| | `Cowok` | ✅ Laki-laki |
| | `Pria` | ✅ Laki-laki |
| | `Perempuan` | ✅ Perempuan |
| | `perempuan` | ✅ Perempuan |
| | `Female` | ✅ Perempuan |
| | `Wanita` | ✅ Wanita |

### Format yang DITOLAK ❌:

- Kolom kosong (WAJIB diisi!)
- Format tidak sesuai: `Pria/Wanita`, `M/F`, `Laki/Perempuan`, dll
- Spasi berlebih: `  L  ` (akan dipotong secara otomatis)

---

## 📅 Format Tanggal Lahir

**Format WAJIB: `YYYY-MM-DD`**

| Contoh | ✅ Benar | ❌ Salah |
|--------|---------|---------|
| Tahun 2022, Bulan 05, Hari 15 | `2022-05-15` | `15-05-2022` |
| | | `05/15/2022` |
| | | `15 Mei 2022` |

**Tips di Excel:**
- Jika menggunakan format tanggal, ubah ke format Text atau gunakan custom format `YYYY-MM-DD`
- Hindari format tanggal default Excel yang bisa berbeda per region

---

## ✅ CHECKLIST Sebelum Import

- [ ] Kolom **Nama Balita** sudah diisi semua baris
- [ ] Kolom **Jenis Kelamin** sudah diisi dengan format yang benar (L/F/1/2 atau Laki-laki/Perempuan)
- [ ] Kolom **Tanggal Lahir** sudah menggunakan format `YYYY-MM-DD`
- [ ] File dalam format **`.xlsx`** atau **`.xls`**
- [ ] Tidak ada baris kosong di bagian tengah data
- [ ] Data sudah dicek di baris pertama untuk memastikan format benar

---

## 🔍 Contoh Data yang BENAR

| Nama Balita | Jenis Kelamin | Tanggal Lahir (YYYY-MM-DD) | NIK | Nama Orang Tua | Alamat |
|---|---|---|---|---|---|
| Budi Santoso | L | 2022-05-15 | 1234567890123456 | Ani Suryanti | Jl. Merdeka No. 10 |
| Siti Nurhaliza | 2 | 2023-03-20 | 1234567890123457 | Sinta Wijaya | Jl. Sudirman No. 5 |
| Rudi Hermanto | Laki-laki | 2021-07-10 | | | Jl. Ahmad Yani No. 8 |
| Dewi Lestari | Perempuan | 2020-11-25 | 1234567890123458 | Rini Susanti | |

---

## ❌ Contoh Data yang SALAH

| Nama Balita | Jenis Kelamin | Tanggal Lahir | Masalah |
|---|---|---|---|
| | L | 2022-05-15 | ❌ Nama kosong |
| Budi Santoso | M | 15-05-2022 | ❌ Jenis Kelamin "M" tidak valid, Format tanggal salah |
| Siti Nurhaliza | Perempuan Muda | 2023-03-20 | ❌ Jenis Kelamin tidak standar |
| Rudi Hermanto |  | 2021-07-10 | ❌ Jenis Kelamin kosong |

---

## 🚀 Langkah Import

1. **Download template** → Klik tombol "Download Template Excel"
2. **Isi data** → Ikuti format di atas, terutama kolom **Jenis Kelamin**
3. **Simpan file** → Format `.xlsx` atau `.xls`
4. **Upload** → Klik "Import Excel" dan pilih file
5. **Tunggu** → Sistem akan menampilkan hasil import
6. **Periksa error** → Jika ada error, perbaiki dan upload ulang

---

## ⚠️ Pesan Error & Solusi

| Error | Penyebab | Solusi |
|-------|---------|--------|
| `Jenis Kelamin tidak valid` | Format kolom salah atau kosong | Gunakan: L, F, 1, 2, Laki-laki, atau Perempuan |
| `Nama Balita tidak boleh kosong` | Kolom nama balita kosong | Pastikan semua baris punya nama |
| `Tanggal tidak valid` | Format tanggal salah | Gunakan format `YYYY-MM-DD` |
| `Data sudah ada` | Data duplikat | Periksa data yang sudah ada di sistem |

---

## 📞 Butuh Bantuan?

Jika masih ada masalah:
1. Periksa kembali format kolom **Jenis Kelamin** (sering jadi penyebab)
2. Pastikan tanggal menggunakan format `YYYY-MM-DD`
3. Lihat detail error di pesan yang ditampilkan sistem
4. Hubungi administrator sistem

---

**Terakhir diperbarui: 2026-11-16**
