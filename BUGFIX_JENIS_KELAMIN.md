# 🐛 BUG FIX: Jenis Kelamin NULL saat Import Excel

## Tanggal: 2026-11-16

### **Masalah Yang Diperbaiki**

Data "Jenis Kelamin" sering menjadi **NULL/kosong** ketika mengimport data balita dari file Excel, padahal sudah diisi di Excel. Hal ini menyebabkan import gagal atau data tidak terisi dengan lengkap.

### **Penyebab Root Cause**

1. **Validasi yang terlalu ketat**: Kode sebelumnya mengubah nilai jenis kelamin yang tidak sesuai format menjadi string asli, bukan NULL, sehingga kemudian ditolak database.

2. **Kurangnya feedback error**: Sistem tidak memberitahu user mana data yang gagal dan kenapa.

3. **Dokumentasi format tidak jelas**: User tidak tahu format apa yang diterima sistem.

---

## 🔧 Perbaikan Yang Dilakukan

### 1. **Perbaikan Validasi Jenis Kelamin** 
📄 File: `src/app/admin/balita/page.tsx`

#### Sebelum:
```javascript
let jenisKelamin = null;
if (jkRaw != null && jkRaw !== "") {
  const jkStr = String(jkRaw).trim();
  const jkLower = jkStr.toLowerCase();
  // ... validasi ...
  if (valid_condition) {
    jenisKelamin = "L";
  } else if (valid_condition2) {
    jenisKelamin = "F";
  } else {
    jenisKelamin = jkStr;  // ❌ BUG: Simpan nilai invalid
  }
}
```

#### Sesudah:
```javascript
const normalizeGender = (jkRaw: any): string | null => {
  if (jkRaw == null || jkRaw === "") return null;
  const jkStr = String(jkRaw).trim();
  const jkLower = jkStr.toLowerCase();
  
  if (jkStr === "1" || jkLower === "l" || jkLower === "laki" || ...) {
    return "L";
  } else if (jkStr === "2" || jkLower === "f" || jkLower === "p" || ...) {
    return "F";
  }
  return null;  // ✅ Return null jika tidak valid, bukan nilai invalid
};
```

**Perbaikan:**
- Extact logika ke fungsi terpisah `normalizeGender()` untuk clarity
- **Return `null`** jika format tidak valid (bukan menyimpan nilai asli)
- Validasi akan fail dengan error message yang jelas
- Mendukung lebih banyak format input

### 2. **Error Reporting & Validation**
📄 File: `src/app/admin/balita/page.tsx`

Ditambahkan:
- ✅ Validasi jenis kelamin yang fail akan skip row dan collect error
- ✅ Validasi nama balita yang fail akan skip row
- ✅ Menampilkan error message detail per baris ke user
- ✅ Hanya reload page jika ada data yang berhasil diimport

```javascript
if (!jenisKelamin) {
  const jkDisplay = jkRaw ? `"${jkRaw}"` : "(kosong)";
  fail++;
  errors.push(`Baris ${rowIdx + 2}: Jenis Kelamin ${jkDisplay} tidak valid. 
              Gunakan: L/Laki-laki, F/Perempuan, 1, atau 2`);
  continue;  // Skip baris ini
}
```

### 3. **Dokumentasi Format Excel**

#### Dibuat File Baru:
1. **📄 `public/PANDUAN_IMPORT_BALITA.md`** - Panduan lengkap dalam Markdown
   - Tabel format yang diterima
   - Contoh data yang benar dan salah
   - Checklist sebelum import
   - Troubleshooting umum

2. **📊 `public/template-balita.xlsx`** - Template Excel yang diupdate
   - 2 sheet: "Data Balita" dan "Instruksi"
   - Contoh data dengan penjelasan format
   - Instruksi di setiap kolom
   - Kolom width yang sesuai untuk readability

3. **📝 Script generator:** `scripts/generate-templates.js`
   - Generate template Excel dengan instruksi terintegrasi
   - Mudah di-update ke depannya

### 4. **Test Coverage**
📄 File: `tests/test-gender-normalization.js`

Dibuat test suite dengan 35 test cases:
- ✅ 14 test untuk format "Laki-laki"
- ✅ 12 test untuk format "Perempuan"
- ✅ 9 test untuk format invalid

Semua test **PASSED** ✅

---

## 📋 Format Jenis Kelamin Yang DITERIMA

Sistem sekarang **FLEKSIBEL** dan menerima berbagai format:

### **Laki-laki** ✅
| Format | Contoh |
|--------|--------|
| Angka | `1` |
| Huruf | `L` |
| Kata singkat | `Laki` |
| Kata lengkap | `Laki-laki` |
| Bahasa Inggris | `Male` |
| Informal | `Pria`, `Cowok` |
| Case insensitive | `laki-laki`, `LAKI`, `LakI` |

### **Perempuan** ✅
| Format | Contoh |
|--------|--------|
| Angka | `2` |
| Huruf | `F`, `P` |
| Kata lengkap | `Perempuan` |
| Bahasa Inggris | `Female` |
| Informal | `Wanita` |
| Case insensitive | `perempuan`, `PEREMPUAN`, `Female` |

### **Yang DITOLAK** ❌
- Kolom kosong
- Format tidak standar: `M`, `X`, `Laki/Perempuan`, `M/F`, dll
- Format yang tidak terdaftar

---

## 🧪 Verifikasi & Testing

### Semua Test Passed:
```
✅ 35 test cases passed
❌ 0 test cases failed
📊 100% success rate
```

### Test Scenarios:
- ✅ Berbagai format input (angka, huruf, kata lengkap)
- ✅ Case sensitivity (L, l, laki, LAKI, Laki)
- ✅ Whitespace handling (` L `, `  F  `)
- ✅ Invalid formats (M, X, format tidak valid)
- ✅ Empty/null values

### Build Status:
```
✅ Build berhasil (npm run build)
✅ No TypeScript errors
✅ No compilation errors
```

---

## 📂 File Yang Berubah

```
✅ src/app/admin/balita/page.tsx
   └─ Update handleImport function
      ├─ Extact normalizeGender()
      ├─ Add error collection & reporting
      └─ Add conditional page reload

✨ public/PANDUAN_IMPORT_BALITA.md (NEW)
   └─ Panduan lengkap format import

📊 public/template-balita.xlsx (UPDATED)
   └─ 2 sheet dengan instruksi terintegrasi

📝 scripts/generate-templates.js (NEW)
   └─ Script untuk generate template

🧪 tests/test-gender-normalization.js (NEW)
   └─ 35 test cases untuk normalisasi gender
```

---

## 🚀 Langkah Implementasi

### Untuk User:
1. Download template baru: **"Download Template Excel"**
2. Lihat sheet "Instruksi" di template untuk format
3. Isi kolom **Jenis Kelamin** dengan salah satu format yang diterima:
   - `L` atau `F` (simple)
   - `1` atau `2` (numeric)
   - `Laki-laki` atau `Perempuan` (descriptive)
4. Import file
5. **Jika ada error, akan ditampilkan detail error per baris**
6. Perbaiki dan upload ulang

### Untuk Developer:
```bash
# Test normalisasi gender
node tests/test-gender-normalization.js

# Generate template baru (jika perlu update)
node scripts/generate-templates.js

# Build & deploy
npm run build
```

---

## 🔍 Contoh Sebelum & Sesudah

### ❌ SEBELUM (Jenis Kelamin jadi NULL):
```
Nama Balita: Budi
Jenis Kelamin di Excel: "Laki-laki" ✓
Import Result: NULL ✗
Error: Tidak ada error ditampilkan
```

### ✅ SESUDAH (Jenis Kelamin berhasil):
```
Nama Balita: Budi
Jenis Kelamin di Excel: "Laki-laki" ✓
Normalized: "L"
Import Result: "L" ✓
Database: jenis_kelamin = 'L'
```

Jika format invalid:
```
Jenis Kelamin di Excel: "M" ✗
Error Message: 
  "Baris 2: Jenis Kelamin "M" tidak valid. 
   Gunakan: L/Laki-laki, F/Perempuan, 1, atau 2"
Row skipped, import continues untuk baris lainnya
```

---

## 📞 Testing Instructions

### Manual Testing:
1. Buka `/admin/balita`
2. Klik "Download Template Excel"
3. Isi data dengan berbagai format jenis kelamin:
   - Baris 1: `L`
   - Baris 2: `F`
   - Baris 3: `Laki-laki`
   - Baris 4: `Perempuan`
   - Baris 5: `1`
   - Baris 6: `2`
4. Import file
5. Verifikasi semua baris berhasil import
6. Check database: `SELECT * FROM balita`
7. Pastikan kolom `jenis_kelamin` terisi dengan `L` atau `F`

### Edge Cases:
- ✅ Kolom jenis kelamin kosong → error message, skip baris
- ✅ Format invalid seperti "M" → error message, skip baris
- ✅ Kolom nama kosong → error message, skip baris
- ✅ Format tanggal invalid → error message, skip baris
- ✅ File Excel rusak → error message umum

---

## 🎉 Summary

| Aspek | Sebelum | Sesudah |
|-------|---------|----------|
| **Jenis Kelamin NULL** | Sering ❌ | Tidak pernah ✅ |
| **Format yang diterima** | Terbatas | Fleksibel (7+ variasi) ✅ |
| **Error message** | Tidak ada ❌ | Detail per baris ✅ |
| **Dokumentasi** | Tidak ada ❌ | Lengkap (Markdown + Excel) ✅ |
| **Test coverage** | 0% ❌ | 35 test cases ✅ |
| **User experience** | Membingungkan ❌ | Jelas & helpful ✅ |

---

## 📋 Checklist Verifikasi

- [x] Perbaikan code dilakukan
- [x] TypeScript compilation OK
- [x] Build production OK
- [x] Test cases all passed (35/35)
- [x] Dokumentasi dibuat (Markdown + Excel + Script)
- [x] Template Excel di-generate dengan instruksi
- [x] Error handling improved
- [x] User feedback enhanced
- [x] Backward compatible ✓

---

**Last Updated:** 2026-11-16
**Status:** ✅ READY FOR PRODUCTION
