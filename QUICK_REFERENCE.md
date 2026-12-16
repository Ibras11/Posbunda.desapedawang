# 📌 QUICK REFERENCE - Jenis Kelamin Import

## Format Singkat yang Diterima

### ✅ LAKI-LAKI
```
1              L              Laki          Laki-laki
Male           Pria           Cowok         (case-insensitive)
```

### ✅ PEREMPUAN  
```
2              F              P              Perempuan
Female         Wanita         (case-insensitive)
```

## ❌ JANGAN Gunakan
```
M              X              Laki/Perempuan     (kosong)
M/F            Pria/Wanita    Format lain        Custom format
```

---

## Contoh Benar
```
Nama              Jenis Kelamin    Tanggal Lahir    Status
Budi              L                2022-05-15       ✅ OK
Siti              F                2023-03-20       ✅ OK
Rudi              Laki-laki        2021-07-10       ✅ OK
Dewi              Perempuan        2020-11-25       ✅ OK
```

## Contoh Salah
```
Nama              Jenis Kelamin    Tanggal Lahir    Status
Budi              M                2022-05-15       ❌ Format M invalid
Siti              (kosong)         2023-03-20       ❌ Kolom kosong
Rudi              L                15-05-2022       ❌ Tanggal format salah
```

---

## Tanggal Lahir Format

**WAJIB:** `YYYY-MM-DD`

```
✅ BENAR:        ❌ SALAH:
2022-05-15       15-05-2022
2023-01-01       01/01/2023
2021-12-31       31 Desember 2021
```

---

## Error & Solusi Cepat

| Error | Perbaikan |
|-------|-----------|
| `Jenis Kelamin tidak valid` | Ganti ke: L, F, 1, 2, Laki-laki, Perempuan |
| `Nama tidak boleh kosong` | Isi kolom Nama |
| Kolom jenis kelamin NULL | Pastikan kolom tidak kosong dan format benar |

---

**Download Template:** `/admin/balita` → "Download Template Excel"  
**Upload File:** `/admin/balita` → "Import Excel"
