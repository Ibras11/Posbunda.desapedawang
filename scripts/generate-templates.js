const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");

function generateBalitaTemplate() {
  const wsData = [
    // Header row
    [
      "Nama Balita",
      "Jenis Kelamin",
      "Tanggal Lahir (YYYY-MM-DD)",
      "NIK",
      "Nama Orang Tua",
      "Alamat",
    ],
    // Example rows with instructions
    [
      "Budi Santoso (Contoh: Gunakan nama lengkap)",
      "L (atau: 1, Laki-laki, laki-laki, Male, Pria, Cowok)",
      "2022-05-15 (Format: YYYY-MM-DD)",
      "1234567890123456 (Opsional)",
      "Ani Suryanti (Harus sesuai dengan nama di sistem)",
      "Jl. Merdeka No. 10 (Opsional)",
    ],
    [
      "Siti Nurhaliza",
      "F (atau: 2, Perempuan, perempuan, Female, Wanita)",
      "2023-03-20",
      "1234567890123457",
      "Sinta Wijaya",
      "Jl. Sudirman No. 5",
    ],
    // Empty rows for user data
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths
  ws["!cols"] = [
    { wch: 25 }, // Nama Balita
    { wch: 50 }, // Jenis Kelamin (with instructions)
    { wch: 25 }, // Tanggal Lahir
    { wch: 20 }, // NIK
    { wch: 25 }, // Nama Orang Tua
    { wch: 30 }, // Alamat
  ];

  // Add a note sheet with instructions
  const instructionData = [
    ["PANDUAN IMPORT DATA BALITA"],
    [""],
    ["KOLOM JENIS KELAMIN - Format yang DITERIMA:"],
    ["Angka: 1 (Laki-laki) atau 2 (Perempuan)"],
    ["Huruf: L (Laki-laki) atau F/P (Perempuan)"],
    ["Kata lengkap: Laki-laki, laki-laki, Male, Pria, Cowok (untuk Laki-laki)"],
    ["          atau Perempuan, perempuan, Female, Wanita (untuk Perempuan)"],
    [""],
    ["TANGGAL LAHIR - Format WAJIB:"],
    ["YYYY-MM-DD (contoh: 2022-05-15)"],
    ["Jangan gunakan format lain seperti DD-MM-YYYY atau 15/05/2022"],
    [""],
    ["KOLOM NAMA ORANG TUA:"],
    ["Nama harus SESUAI dengan data yang sudah ada di sistem"],
    ["Jika kosong, balita tidak akan terhubung dengan akun orang tua"],
  ];

  const wsInstructions = XLSX.utils.aoa_to_sheet(instructionData);
  wsInstructions["!cols"] = [{ wch: 70 }];

  XLSX.utils.book_append_sheet(wb, ws, "Data Balita");
  XLSX.utils.book_append_sheet(wb, wsInstructions, "Instruksi");

  const outputPath = path.join(__dirname, "../public/template-balita.xlsx");
  XLSX.writeFile(wb, outputPath);
  console.log(`✅ Template Balita dibuat: ${outputPath}`);
}

generateBalitaTemplate();
