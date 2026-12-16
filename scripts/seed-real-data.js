const mysql = require("mysql2/promise");
const { randomBytes, scryptSync } = require("crypto");

function hashPassword(plain) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(plain, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

function calcAgeYears(birthStr) {
  if (!birthStr) return null;
  const b = new Date(birthStr);
  if (isNaN(b.getTime())) return null;
  const now = new Date("2026-11-25");
  let y = now.getFullYear() - b.getFullYear();
  let m = now.getMonth() - b.getMonth();
  if (now.getDate() < b.getDate()) m -= 1;
  if (m < 0) y -= 1;
  return y < 0 ? 0 : y;
}

function calcUmurTeks(birthStr) {
  if (!birthStr) return null;
  const b = new Date(birthStr);
  if (isNaN(b.getTime())) return null;
  const now = new Date("2026-11-25");
  let y = now.getFullYear() - b.getFullYear();
  let m = now.getMonth() - b.getMonth();
  if (now.getDate() < b.getDate()) m -= 1;
  if (m < 0) {
    y -= 1;
    m += 12;
  }
  if (y < 0) return "0 bulan";
  if (y === 0) return `${m} bulan`;
  if (m === 0) return `${y} tahun`;
  return `${y} tahun ${m} bulan`;
}

// ============================================================================
// 1. DATA KADER POSYANDU DESA PEDAWANG TAHUN 2026 (37 KADER, POS 1 - POS 8)
// ============================================================================
const KADER_DATA = [
  { pos: "Pos 1", nama: "Eli Puji Lestari", nik: null },
  { pos: "Pos 1", nama: "Ayu Kumalasari", nik: null },
  { pos: "Pos 1", nama: "Risiyah", nik: "3326076908900002" },
  { pos: "Pos 1", nama: "Mulayimah", nik: null },
  { pos: "Pos 1", nama: "Nur Koriyah", nik: "3326075202990011" },
  { pos: "Pos 1", nama: "Diana Febriyani", nik: null },
  { pos: "Pos 2", nama: "Fetri Sinta", nik: null },
  { pos: "Pos 2", nama: "Widiarsih", nik: null },
  { pos: "Pos 2", nama: "Listyowati", nik: "3326075201860002" },
  { pos: "Pos 2", nama: "Tiyan Handayani", nik: null },
  { pos: "Pos 2", nama: "Yuyun Ika Purwanti", nik: null },
  { pos: "Pos 2", nama: "Kusmiati", nik: null },
  { pos: "Pos 3", nama: "Anis Velianasari", nik: null },
  { pos: "Pos 3", nama: "Veny Purwoningsih", nik: null },
  { pos: "Pos 3", nama: "Nabilah", nik: null },
  { pos: "Pos 3", nama: "Mei Larasati", nik: null },
  { pos: "Pos 3", nama: "Trianah", nik: null },
  { pos: "Pos 3", nama: "Ita Purnamasari", nik: null },
  { pos: "Pos 4", nama: "Tri Widarti", nik: null },
  { pos: "Pos 4", nama: "Musnaeni", nik: "3326075105790001" },
  { pos: "Pos 4", nama: "Yulianti", nik: "3326074207950001" },
  { pos: "Pos 5", nama: "Mursiti", nik: "3326076508000001" },
  { pos: "Pos 5", nama: "Siti Aminah", nik: "3326076711830001" },
  { pos: "Pos 5", nama: "Priyatin", nik: "3326077006710021" },
  { pos: "Pos 5", nama: "Noksiri", nik: "3326075902810002" },
  { pos: "Pos 5", nama: "Irmawati", nik: "3326074610960004" },
  { pos: "Pos 6", nama: "Yatinah", nik: "3326074409790001" },
  { pos: "Pos 6", nama: "Risnawati", nik: "3326076004740002" },
  { pos: "Pos 6", nama: "Tatik Solehatun", nik: "3326075510970001" },
  { pos: "Pos 7", nama: "Rusmiati", nik: null },
  { pos: "Pos 7", nama: "Siti Badah Sumiati", nik: null },
  { pos: "Pos 7", nama: "Siti Nova Komariyah", nik: null },
  { pos: "Pos 7", nama: "Lilis Setyowati", nik: null },
  { pos: "Pos 7", nama: "Yuli Atika", nik: "3326074407990001" },
  { pos: "Pos 8", nama: "Misrohah", nik: "3326075203970002" },
  { pos: "Pos 8", nama: "Muryati", nik: "3326075811690001" },
  { pos: "Pos 8", nama: "Yayuk Hotimah", nik: "3326075001910004" },
];

// ============================================================================
// 2. DATA BALITA & PENGUKURAN PERTUMBUHAN (POS 1 - POS 8, 177 BALITA)
// ============================================================================
const BALITA_DATA = [
  // --- POS 1 (21 balita, PDF page 1: columns TB, BB, LILA, LK) ---
  { pos: "Pos 1", nama: "Arsenio Hengkara", tb: 103, bb: 16, lila: 19, lk: 50 },
  { pos: "Pos 1", nama: "Niken Azalia Prameswari", tb: 88, bb: 11.5, lila: 14, lk: 47 },
  { pos: "Pos 1", nama: "Aizena Zea Al Mahira", tb: 67, bb: 7.9, lila: 15, lk: 43 },
  { pos: "Pos 1", nama: "Kanaya Citra Adzkia", tb: 71, bb: 8.6, lila: 13, lk: 49 },
  { pos: "Pos 1", nama: "Anaya Maylafaizah", tb: 84, bb: 11, lila: 14, lk: 45 },
  { pos: "Pos 1", nama: "Kenzio Fahlevi Mahardika", tb: 96, bb: 17, lila: 17, lk: 51 },
  { pos: "Pos 1", nama: "M. Aibnu Rizki Al Fatih", tb: 99, bb: 15, lila: 15, lk: 48 },
  { pos: "Pos 1", nama: "Aksel", tb: 118, bb: 20, lila: 16, lk: 50 },
  { pos: "Pos 1", nama: "Ayudisa Nayumi Kamaliya", tb: 55, bb: 4.8, lila: 13, lk: 37 },
  { pos: "Pos 1", nama: "Fiolaa Zivana Athalla", tb: 100, bb: 16, lila: 16, lk: 50 },
  { pos: "Pos 1", nama: "Anisa Ramadani Saputri", tb: 75, bb: 10.5, lila: 14, lk: 46 },
  { pos: "Pos 1", nama: "Amira Nur Asyifah", tb: 64, bb: 8, lila: 14, lk: 40 },
  { pos: "Pos 1", nama: "Clarissa", tb: 81, bb: 12, lila: 16, lk: 47 },
  { pos: "Pos 1", nama: "Davindra Aznan Mauza", tb: 83, bb: 12, lila: 13, lk: 50 },
  { pos: "Pos 1", nama: "Hunza Nindra Karima", tb: 65, bb: 8.5, lila: 15, lk: 46 },
  { pos: "Pos 1", nama: "Arshaka Kenzo Davindra", tb: 58, bb: 6.6, lila: 14, lk: 40 },
  { pos: "Pos 1", nama: "M. Zayyan Athallah", tb: 78, bb: 9.5, lila: 14.5, lk: 45 },
  { pos: "Pos 1", nama: "Adifa Ashavina Putri", tb: 85.5, bb: 13, lila: 16, lk: 47 },
  { pos: "Pos 1", nama: "Arda Rozid", tb: 74, bb: 9.5, lila: 15, lk: 46 },
  { pos: "Pos 1", nama: "Abimanyu Gading Giandra", tb: 72, bb: 9, lila: 13, lk: 43 },
  { pos: "Pos 1", nama: "Alaric Arya Lausmana", tb: 73, bb: 9.5, lila: 14, lk: 46 },

  // --- POS 2 (15 balita, PDF page 1: columns BB, TB, LILA, LK) ---
  { pos: "Pos 2", nama: "Aila Arabella Hermawati", bb: 11.4, tb: 92, lila: 15, lk: 48 },
  { pos: "Pos 2", nama: "Reynand Malik Pradipta", bb: 12.2, tb: 90, lila: 16, lk: 50 },
  { pos: "Pos 2", nama: "Devin Zikdhi Andra", bb: 11, tb: 90, lila: 16, lk: 51 },
  { pos: "Pos 2", nama: "Ahmad Furqon Alfarizi", bb: 20.8, tb: 108, lila: 24, lk: 54 },
  { pos: "Pos 2", nama: "M. Afzal Fatian", bb: 9.6, tb: 92, lila: 14, lk: 49 },
  { pos: "Pos 2", nama: "Alisa Raihana Humaira", bb: 14, tb: 99, lila: 16, lk: 51 },
  { pos: "Pos 2", nama: "Mahdi Zaini Haq", bb: 18, tb: 109, lila: 18, lk: 49 },
  { pos: "Pos 2", nama: "Ahmad Irfan Ubayu", bb: 13.9, tb: 105, lila: 15, lk: 49 },
  { pos: "Pos 2", nama: "Anfield Ahmad Zulkarnain", bb: 9.5, tb: 77, lila: 15, lk: 49 },
  { pos: "Pos 2", nama: "Dafiq Ziofan Syahriza", bb: 8, tb: 68, lila: 15, lk: 45 },
  { pos: "Pos 2", nama: "Nathan Altaf K", bb: 10, tb: 78, lila: 18, lk: 44 },
  { pos: "Pos 2", nama: "Abqori Gafi Saputta", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 2", nama: "Desta Egi Widodo", bb: 15.6, tb: 104, lila: 15, lk: 50 },
  { pos: "Pos 2", nama: "Rania Azzahra Khairunnisa", bb: 7, tb: 64, lila: 14, lk: 41 },
  { pos: "Pos 2", nama: "Raveline Septanala Arrinta", bb: 3.1, tb: 49, lila: 9, lk: 35 },

  // --- POS 3 (57 balita, PDF page 1-2 + handwritten Image 9 for rows 39-57) ---
  { pos: "Pos 3", nama: "Zea Fathina Kayra", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Naira Salwa Azzahra", bb: 16.9, tb: 103, lila: 17, lk: 52 },
  { pos: "Pos 3", nama: "Hanafi Farel Al athar", bb: 22, tb: 111, lila: 18, lk: 52 },
  { pos: "Pos 3", nama: "Elshanum Sheris Anya", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "M. Salafi Pamungkas", bb: 16, tb: 96, lila: 17, lk: 51 },
  { pos: "Pos 3", nama: "M. Al fatin Ramadhan", bb: 13.4, tb: null, lila: 13, lk: 52 },
  { pos: "Pos 3", nama: "Belvaria Elsabira Almahira", bb: 14.8, tb: 99, lila: 17, lk: 49 },
  { pos: "Pos 3", nama: "Davindra Ryuga A", bb: 9.2, tb: 76, lila: 16, lk: 47 },
  { pos: "Pos 3", nama: "M. Denzi", bb: 8.9, tb: 100, lila: 14, lk: 47 },
  { pos: "Pos 3", nama: "Arina Embun Wibowo", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "M. Fatan Melviano", bb: 12.6, tb: 99, lila: 14.5, lk: 48 },
  { pos: "Pos 3", nama: "Prameswari Zayana Wisnu", bb: 14.4, tb: 99, lila: 16.5, lk: 49 },
  { pos: "Pos 3", nama: "Munaya Baheera", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Kian Davindra Pranadipta", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Diandra Vania Daniswara", bb: 13.7, tb: 95, lila: 17, lk: 48 },
  { pos: "Pos 3", nama: "Bima Bagas", bb: 10, tb: 74, lila: 16.5, lk: 46 },
  { pos: "Pos 3", nama: "Nagiya Jazlin Almafaza", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Satya Deska Aditya", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Shava Kalista Putri Adreena", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Adiva Arsila Safina", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Atha Hafizh Fatailah", bb: 16.5, tb: 104, lila: 16, lk: 51 },
  { pos: "Pos 3", nama: "Arumi Mahera", bb: 14.8, tb: 103, lila: 16, lk: 49 },
  { pos: "Pos 3", nama: "Givari Syafi Muzaki", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "M. Rayan Al Akhtar", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Gita Dinara Nasya", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Restu Indah Kumalasari", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Kirana Almahira", bb: 14.5, tb: 99.6, lila: 15, lk: 51 },
  { pos: "Pos 3", nama: "Galih Bayu Aji", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Fara Nisha Amanda", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "M. Uwais Al Qorri", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Arkana Kenan Sadafi", bb: 9.9, tb: 80.5, lila: 16, lk: 48 },
  { pos: "Pos 3", nama: "M. Daniel Al faro", bb: 15.7, tb: 103, lila: 15, lk: 50 },
  { pos: "Pos 3", nama: "M. Reyndra Ardhana", bb: 10, tb: 75, lila: 16, lk: 48 },
  { pos: "Pos 3", nama: "Nadif Abqori Pranaja", bb: 19.6, tb: 107, lila: 16, lk: 51 },
  { pos: "Pos 3", nama: "Livia Maureen Juandi", bb: 15.1, tb: 102, lila: 15, lk: 50 },
  { pos: "Pos 3", nama: "Arcelio Zafier", bb: 9.3, tb: 81, lila: 14, lk: 48 },
  { pos: "Pos 3", nama: "Nazila Mezura", bb: 11.1, tb: 85, lila: 15, lk: 48 },
  { pos: "Pos 3", nama: "Ara Sheza Lafatun Nisa", bb: 9.8, tb: 76, lila: 15, lk: 47 },
  // Pos 3 rows 39-57 enriched with Image 9 (TTL, NIK, Orang Tua)
  { pos: "Pos 3", nama: "M. Bilal Al Fatin", nik: "3326071109230001", jk: "L", tglLahir: "2023-09-11", ortu: "Kurniyah / Ditop", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Rasya Armito K.", nik: null, jk: "L", tglLahir: "2024-11-25", ortu: "Yunita / Raminto", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Argantara Prasetio", nik: "3326072302250001", jk: "L", tglLahir: "2025-02-23", ortu: "Nur Hikmah / Abdul", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Kenzi Algaizan", nik: "3326072104250004", jk: "L", tglLahir: "2025-04-21", ortu: "Tika Agustina / Nurman", bb: 10, tb: 79, lila: 15.5, lk: 48 },
  { pos: "Pos 3", nama: "Nehan Aksa B.", nik: "3326072104250006", jk: "L", tglLahir: "2025-04-21", ortu: "Hafidloh / Saronto", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Aluna Freeya Nadifa", nik: "3326075607250001", jk: "F", tglLahir: "2025-07-16", ortu: "Kurniyah", bb: 10, tb: 77, lila: 15, lk: 49 },
  { pos: "Pos 3", nama: "M. Kaafi Sarkara Azza", nik: "3326070207250002", jk: "L", tglLahir: "2025-07-02", ortu: "Novita Sari / M. Azza", bb: 8.7, tb: 77.5, lila: 14, lk: 47 },
  { pos: "Pos 3", nama: "Javas Rigana Sabit", nik: "3326071310230002", jk: "L", tglLahir: "2023-10-13", ortu: "Ayu Lestari / Dwi Harto", bb: 15, tb: 100, lila: 16, lk: 50 },
  { pos: "Pos 3", nama: "Gina Agata Ayara", nik: "3326075211250001", jk: "F", tglLahir: "2025-11-12", ortu: "Ika Yuliana / Ayar", bb: 8.1, tb: 71, lila: null, lk: null }, // PDF tertulis 81 -> 8.1 kg
  { pos: "Pos 3", nama: "A. Gibran Arstya A.", nik: "3326132204250001", jk: "L", tglLahir: "2025-04-22", ortu: "Rosi Alfiana / Abdul", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Alisha Mikaila Aprilia", nik: null, jk: "F", tglLahir: "2026-04-24", ortu: "Anas Sundari / Pujo Utomo", bb: 7, tb: 64, lila: 16, lk: 42 },
  { pos: "Pos 3", nama: "Ibnu Rijal Husaini", nik: null, jk: "L", tglLahir: "2026-03-03", ortu: "Suwarni / Mufaqih H.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Rey Saka Arkatama", nik: null, jk: "L", tglLahir: null, ortu: "Kurnia / Fauzi", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 3", nama: "Mahreen Viona Putri", nik: null, jk: "F", tglLahir: "2026-08-13", ortu: "Supriyanto / Ili Tri", bb: 5.5, tb: 58, lila: 13, lk: 39 },
  { pos: "Pos 3", nama: "Andra Riki Wijaya", nik: "3326070108260001", jk: "L", tglLahir: "2026-09-01", ortu: "Vera Agustina / Heriyanto", bb: 6.4, tb: 61, lila: 14, lk: 41 },
  { pos: "Pos 3", nama: "Arsaka Pradipta Zauqi", nik: null, jk: "L", tglLahir: "2026-07-03", ortu: "Khotimah / A. Hafit", bb: 6.8, tb: 57, lila: 15, lk: 40 },
  { pos: "Pos 3", nama: "Kiara Alresya Zevanya", nik: null, jk: "F", tglLahir: "2026-07-30", ortu: "Safitra Y. / Bayu P.", bb: 7.4, tb: 60, lila: 15, lk: 40 },
  { pos: "Pos 3", nama: "Elmeira Nafa Hasna", nik: null, jk: "F", tglLahir: "2026-09-08", ortu: "Tanti / Hasar", bb: 5.1, tb: 53, lila: 13, lk: 38 },
  { pos: "Pos 3", nama: "Zihanka Abizeve Giani", nik: null, jk: "F", tglLahir: "2026-09-19", ortu: "Rini Listia / Darso", bb: 5.6, tb: 55, lila: 14, lk: 39 }, // PDF tertulis 56 -> 5.6 kg

  // --- POS 4 (9 balita, PDF page 2) ---
  { pos: "Pos 4", nama: "Attaya Ainun Nasya", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 4", nama: "Gerred Elvan Ibrahim", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 4", nama: "Arshad Sabilul Nafis", bb: 15.1, tb: 103, lila: 16, lk: 50 },
  { pos: "Pos 4", nama: "Harun Arrasyid", bb: 12.5, tb: 96, lila: 15.5, lk: 50 },
  { pos: "Pos 4", nama: "Aurelia Almasyara", bb: 11.6, tb: 87, lila: 17, lk: 49 },
  { pos: "Pos 4", nama: "Fatania Safira", bb: 12.6, tb: 91, lila: 17, lk: 48 },
  { pos: "Pos 4", nama: "Muhammad Raditya Zaidan", bb: 12.2, tb: 84, lila: 18, lk: 49 },
  { pos: "Pos 4", nama: "Eka Sabrina", bb: 9, tb: 81, lila: 16, lk: 48 },
  { pos: "Pos 4", nama: "Muhammad Adriansyah", bb: 9.8, tb: 77, lila: 17, lk: 46 },

  // --- POS 5 (12 balita, PDF page 2) ---
  { pos: "Pos 5", nama: "Hafizah Humaira", bb: 20.2, tb: 112, lila: 21, lk: 49 },
  { pos: "Pos 5", nama: "Naufal Syahreza", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 5", nama: "Keenan Hanif Khairullah", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 5", nama: "Farah Nurul Aulia", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 5", nama: "M. Alvarendra Melviano", bb: 13.5, tb: 95.7, lila: 18, lk: 49 },
  { pos: "Pos 5", nama: "Elsava Adriyani", bb: 14.4, tb: 103.7, lila: 17, lk: 51 },
  { pos: "Pos 5", nama: "Alinda Pratiwi", bb: 9.8, tb: 84.7, lila: 15, lk: 47 },
  { pos: "Pos 5", nama: "Syafid Firmansyah", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 5", nama: "Sindi Qinanti", bb: 13.9, tb: 98.7, lila: 18, lk: 50 },
  { pos: "Pos 5", nama: "A. Abizar Muttaqin", bb: 9.2, tb: 84.7, lila: 14, lk: 48 },
  { pos: "Pos 5", nama: "Annasya Adrina Saila", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 5", nama: "M. Azriel Alvaro", bb: 11.2, tb: 78.7, lila: 17, lk: 48 },

  // --- POS 6 (37 balita, PDF page 2) ---
  { pos: "Pos 6", nama: "Elena Giska P", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "M. Miftahul F.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Dava Adarli", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Zoya Ramadhani", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "M. Ali Jabar", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Nasya Sabrina A.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "M. Daffa Alfareza R.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Fatimah Nur Safitri", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Arsandi Fahrul Zaidan", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Elmisa Berliana A", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Dhevin Virendra", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Khauren Viona", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Raka Jaya Laksono", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Alfarenda Kenzie R.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "M. Abbas", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Almira Hanum", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Alesha Afsin P.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Nadiva Khairin F.", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Shofiatul Aulia", bb: 10.7, tb: 87, lila: 14, lk: 46 }, // PDF tertulis 8,7 -> 87 cm
  { pos: "Pos 6", nama: "Ahmad Faisal", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Aurelia Salsabila Putri", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Zayyan Arkan Farzani", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Narendra Atharazka", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Laelatul Sabian", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Bismantaka A", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Rama Nurfadila", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Raynella Freya Azqiara", bb: 10.6, tb: 82, lila: 13, lk: 48 },
  { pos: "Pos 6", nama: "Maezura Niskalarumi", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Sakha Zayyan Elrumi", bb: 10.2, tb: null, lila: null, lk: 48 },
  { pos: "Pos 6", nama: "Rajendra Bhama A.", bb: 8.9, tb: 75, lila: 14, lk: 48 },
  { pos: "Pos 6", nama: "Hannah Aghniya Ramadhani", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Mahmada Afifah", bb: 10, tb: 81, lila: 16, lk: 46 },
  { pos: "Pos 6", nama: "Felicia Kayla Sabrina", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Albiru Four Kalimasada", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 6", nama: "Nimas Aghnia Sanjaya", bb: 7.2, tb: null, lila: 14, lk: 43 },
  { pos: "Pos 6", nama: "Manarul Hidayat", bb: 8.8, tb: 74, lila: 15, lk: 47 }, // PDF tertukar LILA 47 / LK 15
  { pos: "Pos 6", nama: "Zavia Walvarendra", bb: 8.5, tb: 70, lila: 14, lk: 45 },

  // --- POS 7 (19 balita, merged CSV DAFTAR DATA BALITA + PDF Pos 7) ---
  { pos: "Pos 7", nama: "Aisyah Kayla Putri", nik: "3326074409210001", jk: "F", tglLahir: "2021-09-04", bb: 16.4, tb: 112, lila: 18, lk: 51 },
  { pos: "Pos 7", nama: "Agus Pudjo Rahardjo", nik: "3326071905230001", jk: "L", tglLahir: "2023-05-09", bb: 12.4, tb: 94, lila: 15, lk: 49 },
  { pos: "Pos 7", nama: "Arjuna Farhan Ibrahim", nik: "3326072306230001", jk: "L", tglLahir: "2023-06-23", bb: 16.1, tb: 103, lila: 18, lk: 51 },
  { pos: "Pos 7", nama: "Alesha Ghina Hasna", nik: "33260770001240001", jk: "F", tglLahir: "2024-01-30", bb: 11.45, tb: 89, lila: 15, lk: 47 },
  { pos: "Pos 7", nama: "Ali Pasha", nik: "3326072302230001", jk: "L", tglLahir: "2023-02-13", bb: 13.1, tb: 97, lila: 14, lk: 49 },
  { pos: "Pos 7", nama: "David Alfarizi", nik: "3326070412210001", jk: "L", tglLahir: "2021-12-04", bb: 16.2, tb: 100, lila: 15, lk: 50 },
  { pos: "Pos 7", nama: "Elkan Sauqy Umbara", nik: "3326071202240061", jk: "L", tglLahir: "2024-02-12", bb: 15.25, tb: 96, lila: 14, lk: 53 },
  { pos: "Pos 7", nama: "Jasmin Baheera", nik: "3326064503240001", jk: "F", tglLahir: "2024-03-05", bb: 11.45, tb: 89, lila: 15, lk: 46.5 },
  { pos: "Pos 7", nama: "Maisya Rezkia Saputri", nik: "3326075805240002", jk: "F", tglLahir: "2024-05-18", bb: 9.8, tb: 84, lila: 14, lk: 48 },
  { pos: "Pos 7", nama: "Niken Larassati", nik: "3326074511210001", jk: "F", tglLahir: "2021-11-05", bb: 18.9, tb: 112, lila: 19, lk: 51 },
  { pos: "Pos 7", nama: "Muhammad Daffa", nik: "3326070910210002", jk: "L", tglLahir: "2021-10-09", bb: 13.6, tb: 106, lila: 15, lk: 50 },
  { pos: "Pos 7", nama: "Muhammad Hasbi Arzaki", nik: "3326070506220004", jk: "L", tglLahir: "2022-06-05", bb: 13.1, tb: 99, lila: 16, lk: 49 },
  { pos: "Pos 7", nama: "Muhammad Akhyar Mirza", nik: "33260", jk: "L", tglLahir: "2023-01-16", bb: 14.2, tb: 98, lila: 17, lk: 48 },
  { pos: "Pos 7", nama: "Muhammad Fillio Rafisky Haikal", nik: "3326071007230001", jk: "L", tglLahir: "2023-07-10", bb: 13, tb: 99, lila: 14, lk: 51 },
  { pos: "Pos 7", nama: "Muhammad Aknan Habibi", nik: "3326071702240001", jk: "L", tglLahir: "2024-02-17", bb: 10.5, tb: 85, lila: 15, lk: 47 },
  { pos: "Pos 7", nama: "Shaquile Ghafi", nik: "3326070209210002", jk: "L", tglLahir: "2021-09-02", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 7", nama: "Felisha Ilvira Savianatunasah", nik: "3326074702250003", jk: "F", tglLahir: "2025-02-07", bb: 8.7, tb: 75, lila: 14, lk: 46 },
  { pos: "Pos 7", nama: "Elziro Zionathan Antonio", nik: "3326072805250001", jk: "L", tglLahir: "2025-05-18", bb: 13, tb: 82, lila: 16, lk: 48 },
  { pos: "Pos 7", nama: "Gendis Camella Azkayra", nik: "3326075209260001", jk: "F", tglLahir: "2026-09-02", bb: 4.1, tb: 52, lila: 10, lk: 36.4 }, // PDF tertulis 306,4 -> 36.4 cm

  // --- POS 8 (7 balita, merged Image 1 Dk. Sonto + PDF Pos 8) ---
  { pos: "Pos 8", nama: "Anisa Tiara Putri", nik: "3326075909220001", jk: "F", tglLahir: "2022-09-19", ortu: "Siswadi / Kasih", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 8", nama: "Erina Resyakila", nik: "3326075102230001", jk: "F", tglLahir: "2023-02-11", ortu: "Ari Taufik / Indayati", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: 13.2, tb: 94, lila: 15, lk: 46 },
  { pos: "Pos 8", nama: "Abiyaz Azka Alfarizqi", nik: "3326071003240001", jk: "L", tglLahir: "2024-03-10", ortu: "Kurniawan / Feni Setyaningsih", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: null, tb: null, lila: null, lk: null },
  { pos: "Pos 8", nama: "Muhammad Rasya Virendra", nik: "3326072903240001", jk: "L", tglLahir: "2024-03-29", ortu: "Oji Sutio / Kriswati", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: 10, tb: 83, lila: 15, lk: 47 },
  { pos: "Pos 8", nama: "Mahesa Revan Kenji Atharis", nik: "3326072704240001", jk: "L", tglLahir: "2024-04-27", ortu: "Suparto / Tatik Solehatun", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: 10, tb: null, lila: null, lk: null },
  { pos: "Pos 8", nama: "Kikanaya Arsyilla Fitriani", nik: "3326076805240003", jk: "F", tglLahir: "2024-05-28", ortu: "Kuswanto / Imanunah", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: 10.5, tb: 86, lila: 15.5, lk: 48 },
  { pos: "Pos 8", nama: "Gendis Arum", nik: "3326076207240001", jk: "F", tglLahir: "2024-07-22", ortu: "Ari Taufik / Indayati", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)", bb: 11.3, tb: 86, lila: 14, lk: 45.5 },
];

// ============================================================================
// 3. DATA TK / PAUD (PRASEKOLAH) - Image 1 rows 8-10 (born 2019-2020)
// ============================================================================
const TK_PAUD_DATA = [
  { nama: "Azkiya Farannisa Aznii", nik: "3326075111190001", jk: "P", tgl_lahir: "2019-11-10", jenjang: "TK", nama_sekolah: "TK Desa Pedawang", nama_orang_tua: "Kunhadi / Risnawati", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)" },
  { nama: "Aisyah Fatma Wijaya", nik: "3326075404200001", jk: "P", tgl_lahir: "2020-04-14", jenjang: "TK", nama_sekolah: "TK Desa Pedawang", nama_orang_tua: "Mawan / Dewi Mirnawati", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)" },
  { nama: "Karina Amelia Putri", nik: "3326075005200001", jk: "P", tgl_lahir: "2020-05-10", jenjang: "TK", nama_sekolah: "TK Desa Pedawang", nama_orang_tua: "Kuswanto / Imanunah", alamat: "Dk. Sonto, Desa Pedawang (Pos 8)" },
];

// ============================================================================
// 4. DATA REMAJA (27 REMAJA: 1-14 CSV + 15-27 Image 2)
// ============================================================================
const REMAJA_DATA = [
  // 1-14 dari CSV DAFTAR DATA REMAJA
  { nama: "Salwa Azza Azulfa", nik: "3326076611140001", jk: "P", tgl_lahir: "2014-11-26", jenjang: "SD", keterangan: null },
  { nama: "Inayati Nur Maulida", nik: "3326076512140001", jk: "P", tgl_lahir: "2014-12-25", jenjang: "SD", keterangan: null },
  { nama: "Anisah Naila Salma", nik: "3326075002150004", jk: "P", tgl_lahir: "2015-02-10", jenjang: "SD", keterangan: null },
  { nama: "Ludfia Putri Ramadhanti", nik: "3326064207150001", jk: "P", tgl_lahir: "2015-07-02", jenjang: "SD", keterangan: null },
  { nama: "Rismayati", nik: "3326074906140005", jk: "P", tgl_lahir: "2014-06-09", jenjang: "SD", keterangan: null },
  { nama: "Najwa Maulida", nik: "3326075205140002", jk: "P", tgl_lahir: "2014-05-12", jenjang: "SD", keterangan: null },
  { nama: "Asna Maulaya Rifda", nik: "332607561140001", jk: "P", tgl_lahir: null, jenjang: "SD", keterangan: "NIK hanya 15 digit (kurang 1 digit di bagian bulan/tanggal lahir)" },
  { nama: "Ahmad Rizalul Azkiya", nik: "3326070808120001", jk: "L", tgl_lahir: "2012-08-08", jenjang: "SMP", keterangan: null },
  { nama: "Ayunda Rezkiana", nik: "3326076208160001", jk: "P", tgl_lahir: "2016-08-22", jenjang: "SD", keterangan: null },
  { nama: "Indah Maelansari", nik: "3326077105140001", jk: "P", tgl_lahir: "2014-05-31", jenjang: "SD", keterangan: null },
  { nama: "Hafidz Firullah", nik: "3326071210160001", jk: "L", tgl_lahir: "2016-10-12", jenjang: "SD", keterangan: null },
  { nama: "Nita Rahmawati", nik: "3326074508110001", jk: "P", tgl_lahir: "2011-08-05", jenjang: "SMP", keterangan: null },
  { nama: "Fathan Arka Haditya", nik: "3326072812140002", jk: "L", tgl_lahir: "2014-12-28", jenjang: "SD", keterangan: null },
  { nama: "Yumna Aljadwa", nik: "3326076712120002", jk: "P", tgl_lahir: "2012-12-27", jenjang: "SMP", keterangan: null },
  // 15-27 dari Image 2 (Data Remaja 15-27)
  { nama: "Annarta Andrean", tb: 128, bb: 21.6, tensi: null, lp: null, lla: null },
  { nama: "Arsyah Stania A.", tb: 121, bb: 22.6, tensi: null, lp: null, lla: 20 },
  { nama: "Arif Hidayat", tb: 129, bb: 21.7, tensi: null, lp: null, lla: 18 },
  { nama: "Aditya Saputra", tb: 134, bb: 28.7, tensi: null, lp: null, lla: 20 },
  { nama: "Alif Saputra", tb: 120, bb: 20.9, tensi: null, lp: null, lla: 19 },
  { nama: "Rafif Nur Alim", tb: 120, bb: 20.6, tensi: null, lp: null, lla: 18 },
  { nama: "M. Aufa Rohan", tb: 125, bb: 23, tensi: null, lp: null, lla: 21 },
  { nama: "M. Khoirur Rizal", tb: 148, bb: 43, tensi: null, lp: null, lla: 26.5 },
  { nama: "Irgi Alvaro Rainor", tb: 137, bb: 38.5, tensi: null, lp: null, lla: 27 },
  { nama: "Zatin Ilham", tb: 142, bb: 30.6, tensi: null, lp: null, lla: 21 },
  { nama: "Ahmad Fauzan", tb: 152, bb: 37.8, tensi: null, lp: null, lla: 20 },
  { nama: "Rahma Aistiana", tb: 156, bb: 50, tensi: null, lp: null, lla: null },
  { nama: "Laila Ane Ritanti", tb: 152, bb: 39.6, tensi: null, lp: null, lla: null },
];

// ============================================================================
// 5. DATA DEWASA (72 DEWASA: CSV 8 + Img5 3 + Img6 7 + Img7 21 + Img8 22 + Img10 11)
// ============================================================================
const DEWASA_DATA = [
  // CSV DAFTAR DATA DEWASA (TERBARU) - 8 rows
  { nama: "Ani Ayah Hikmah", nik: "3326065002970001", jk: "P", tgl_lahir: "1997-02-10", alamat: "Desa Pedawang", keterangan: null },
  { nama: "Yuli Atika", nik: "3326074407990001", jk: "P", tgl_lahir: "1999-07-04", alamat: "Desa Pedawang (Pos 7)", keterangan: "Kader Pos 7" },
  { nama: "Lilik Wahyutri", nik: "3326076005000001", jk: "P", tgl_lahir: "2000-05-20", alamat: "Desa Pedawang", keterangan: null },
  { nama: "Tarminah", nik: "3326076002800001", jk: "P", tgl_lahir: "1980-02-20", alamat: "Desa Pedawang", keterangan: null },
  { nama: "Masitoh", nik: "3326074912990021", jk: "P", tgl_lahir: "1999-12-09", alamat: "Desa Pedawang", keterangan: null },
  { nama: "Jajilah", nik: "3327074603820024", jk: "P", tgl_lahir: "1982-03-06", alamat: "Desa Pedawang", keterangan: null },
  { nama: "Nur Anisa", nik: "3326116912950001", jk: "P", tgl_lahir: "1995-12-29", alamat: "Desa Pedawang", keterangan: null },
  { nama: "Listyowati", nik: "3326075201860002", jk: "P", tgl_lahir: "1986-01-12", alamat: "Desa Pedawang (Pos 2)", keterangan: "Kader Pos 2" },

  // Image 5 (Dk. Sonto, 20 Oktober 2026 - Pos 6) - 3 rows with measurements
  { nama: "Yatinah", nik: "3326074409790001", jk: "P", tgl_lahir: "1979-09-04", usia: 47, bb: 92, tb: 155, lila: 35, lp: 121, tensi: "179/102", alamat: "Dk. Sonto, Desa Pedawang (Pos 6)", keterangan: "Kader Pos 6 • Cek 20 Okt 2026" },
  { nama: "Risnawati", nik: "3326076004740002", jk: "P", tgl_lahir: "1974-04-20", usia: 32, bb: 57, tb: 155, lila: 27, lp: 78, tensi: "103/70", alamat: "Dk. Sonto, Desa Pedawang (Pos 6)", keterangan: "Kader Pos 6 • Cek 20 Okt 2026" },
  { nama: "Tatik Solehatun", nik: "3326075510970001", jk: "P", tgl_lahir: "1997-10-15", usia: 29, bb: 65, tb: 155, lila: 30, lp: 92, tensi: "116/72", alamat: "Dk. Sonto, Desa Pedawang (Pos 6)", keterangan: "Kader Pos 6 • Cek 20 Okt 2026" },

  // Image 6 (Dewasa Pos 4) - 7 rows
  { nama: "Riski Elawati", nik: "3326075604010003", jk: "P", tgl_lahir: "2001-04-16", alamat: "Desa Pedawang (Pos 4)", keterangan: null },
  { nama: "Daurip", nik: "3326075310680001", jk: "P", tgl_lahir: "1968-10-13", alamat: "Desa Pedawang (Pos 4)", keterangan: null },
  { nama: "Wiwik Maryani", nik: "3326075801030001", jk: "P", tgl_lahir: "2003-01-18", alamat: "Desa Pedawang (Pos 4)", keterangan: null },
  { nama: "Harti", nik: "3326076306860003", jk: "P", tgl_lahir: "1986-06-23", alamat: "Desa Pedawang (Pos 4)", keterangan: null },
  { nama: "Wulan Sari", nik: "3326074307000041", jk: "P", tgl_lahir: "2000-10-16", alamat: "Desa Pedawang (Pos 4)", keterangan: null },
  { nama: "Yulianti", nik: "3326074207950001", jk: "P", tgl_lahir: "1995-07-02", alamat: "Desa Pedawang (Pos 4)", keterangan: "Kader Pos 4" },
  { nama: "Musnaeni", nik: "3326075105790001", jk: "P", tgl_lahir: "1979-05-11", alamat: "Desa Pedawang (Pos 4)", keterangan: "Kader Pos 4" },

  // Image 7 (Dewasa Pos 8) - 21 rows
  { nama: "Kasturah", nik: "3326075004690021", jk: "P", tgl_lahir: "1969-04-10", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Kaltum", nik: "3326075112590021", jk: "P", tgl_lahir: "1959-12-11", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Khofifah", nik: "332506901910005", jk: "P", tgl_lahir: null, alamat: "Desa Pedawang (Pos 8)", keterangan: "NIK perlu cek (15 digit)" },
  { nama: "Jahati", nik: "3326077006700185", jk: "P", tgl_lahir: "1965-09-19", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Darsinah", nik: "3326076001700001", jk: "P", tgl_lahir: "1970-01-20", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Siti Khuzaimah", nik: "3326066211860003", jk: "P", tgl_lahir: "1986-11-22", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Erni Diastuti", nik: "3326075106980001", jk: "P", tgl_lahir: "1998-06-11", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Suprihatin", nik: "3326076805770001", jk: "P", tgl_lahir: "1977-05-28", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Dina Aprilia", nik: "3326074604070004", jk: "P", tgl_lahir: "2007-04-06", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Tri Susanti", nik: "3326076306950002", jk: "P", tgl_lahir: "1995-06-23", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Kartiyah", nik: "3326076201690001", jk: "P", tgl_lahir: "1969-01-22", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Muryati", nik: "3326075811690001", jk: "P", tgl_lahir: "1969-11-18", alamat: "Desa Pedawang (Pos 8)", keterangan: "Kader Pos 8" },
  { nama: "Rohmat", nik: "332607257670001", jk: "L", tgl_lahir: "1967-07-25", alamat: "Desa Pedawang (Pos 8)", keterangan: "NIK perlu cek (15 digit)" },
  { nama: "Warniti", nik: null, jk: "P", tgl_lahir: null, alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Reni Aprilia", nik: "3326074404980004", jk: "P", tgl_lahir: "1998-04-04", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Tika", nik: "3326075601020001", jk: "P", tgl_lahir: "2002-01-16", alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Tariyah", nik: null, jk: "P", tgl_lahir: null, alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Yayuk Hotimah", nik: "3326075001910004", jk: "P", tgl_lahir: "1991-01-10", alamat: "Desa Pedawang (Pos 8)", keterangan: "Kader Pos 8" },
  { nama: "Misrohah", nik: "3326075203970002", jk: "P", tgl_lahir: "1997-03-12", alamat: "Desa Pedawang (Pos 8)", keterangan: "Kader Pos 8" },
  { nama: "Tri Mulyo", nik: null, jk: "L", tgl_lahir: null, alamat: "Desa Pedawang (Pos 8)", keterangan: null },
  { nama: "Suni Slamet", nik: "3326074306650041", jk: "P", tgl_lahir: "1965-06-03", alamat: "Desa Pedawang (Pos 8)", keterangan: null },

  // Image 8 (Dewasa Pos 5) - 22 rows
  { nama: "Turipah", nik: "3326075609830003", jk: "P", tgl_lahir: "1983-09-16", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Septi Kholipah", nik: "3326076309020021", jk: "P", tgl_lahir: "2002-09-23", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Endang Lilis", nik: "3326076908840001", jk: "P", tgl_lahir: "1984-08-29", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Eka Aprilina", nik: "3326075904050001", jk: "P", tgl_lahir: "2005-04-19", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Kasmurah", nik: "3326075507890041", jk: "P", tgl_lahir: "1989-07-15", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Aisah", nik: "3202375507010002", jk: "P", tgl_lahir: "2001-07-15", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Nok Siri", nik: "3326075902810002", jk: "P", tgl_lahir: "1981-02-19", alamat: "Desa Pedawang (Pos 5)", keterangan: "Kader Pos 5" },
  { nama: "Anita", nik: "3326074812940001", jk: "P", tgl_lahir: "1994-12-08", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Ria Indriyani", nik: "3326075505000001", jk: "P", tgl_lahir: "2000-05-15", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Nur Kholifah", nik: "3326076004960002", jk: "P", tgl_lahir: "1996-04-20", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Sri Fadilah", nik: "3326077110940001", jk: "P", tgl_lahir: "1994-10-31", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Mursiti", nik: "3326076508000001", jk: "P", tgl_lahir: "1976-08-01", alamat: "Desa Pedawang (Pos 5)", keterangan: "Kader Pos 5" },
  { nama: "Siti Aminah", nik: "3326076711830001", jk: "P", tgl_lahir: "1983-11-27", alamat: "Desa Pedawang (Pos 5)", keterangan: "Kader Pos 5" },
  { nama: "Dina Sarafah", nik: "3326076703010006", jk: "P", tgl_lahir: "2001-03-27", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Efa Mutiyanti", nik: "3304125303020003", jk: "P", tgl_lahir: "2002-03-13", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Priyatin", nik: "3326077006710021", jk: "P", tgl_lahir: "1980-06-08", alamat: "Desa Pedawang (Pos 5)", keterangan: "Kader Pos 5" },
  { nama: "Irmawati", nik: "3326074610960004", jk: "P", tgl_lahir: "1996-10-06", alamat: "Desa Pedawang (Pos 5)", keterangan: "Kader Pos 5" },
  { nama: "Ita Setyaningsih", nik: "3326074209980001", jk: "P", tgl_lahir: "1998-09-02", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Purwati", nik: "3326074107760009", jk: "P", tgl_lahir: "1976-07-01", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Fatimatun Nisa", nik: "3326075807020001", jk: "P", tgl_lahir: "2002-07-18", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Mumpriyah", nik: "3326074307680001", jk: "P", tgl_lahir: "1968-07-03", alamat: "Desa Pedawang (Pos 5)", keterangan: null },
  { nama: "Tarminah", nik: "3326075810840001", jk: "P", tgl_lahir: "1986-10-18", alamat: "Desa Pedawang (Pos 5)", keterangan: null },

  // Image 10 (Dewasa Pos 1) - 11 rows
  { nama: "Nur Fadilah", nik: "3326075508980003", jk: "P", tgl_lahir: "1998-07-15", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Nur Koriyah", nik: "3326075202990011", jk: "P", tgl_lahir: "1999-02-12", alamat: "Desa Pedawang (Pos 1)", keterangan: "Kader Pos 1" },
  { nama: "Emah", nik: "3326076610920001", jk: "P", tgl_lahir: "1992-10-26", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Uswatun Khasanah", nik: "3326075402000002", jk: "P", tgl_lahir: "2000-02-14", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Surita", nik: "3326074511910001", jk: "P", tgl_lahir: "1990-08-17", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Listianingsih", nik: "3326076906900001", jk: "P", tgl_lahir: "1990-06-29", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Widia Ervina", nik: "3326076907000003", jk: "P", tgl_lahir: "2000-07-29", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Rosowati", nik: "3326077003880001", jk: "P", tgl_lahir: "1988-04-30", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Dwi Mei Musfiroh", nik: "3326075405960002", jk: "P", tgl_lahir: "1996-05-14", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
  { nama: "Risiyah", nik: "3326076908900002", jk: "P", tgl_lahir: "1990-08-29", alamat: "Desa Pedawang (Pos 1)", keterangan: "Kader Pos 1" },
  { nama: "Adek Puspita Anggraini", nik: "3316065711920003", jk: "P", tgl_lahir: "1992-11-17", alamat: "Desa Pedawang (Pos 1)", keterangan: null },
];

// ============================================================================
// 6. DATA LANSIA - NOVEMBER (LENGKAP 1-67) - Image 3
// ============================================================================
const LANSIA_DATA = [
  { nama: "Tarminah", usia: null, bb: 41.6, tb: 149, lp: 68, tensi: "155/97" },
  { nama: "Kasri", usia: 71, bb: 49, tb: 149, lp: 85, tensi: "153/91" },
  { nama: "Susanti", usia: 59, bb: 57, tb: 157, lp: 90, tensi: "137/69" },
  { nama: "Danonah", usia: null, bb: 36, tb: 142, lp: 72, tensi: "158/75" },
  { nama: "Hastuti", usia: 63, bb: 59, tb: 141, lp: 95, tensi: "170/85" },
  { nama: "Sukarsilawati", usia: 61, bb: 58, tb: 148, lp: 87, tensi: "125/93" },
  { nama: "Supakti", usia: 71, bb: 50, tb: 149, lp: 78, tensi: "132/80" },
  { nama: "Cartirah", usia: 57, bb: 57, tb: 145, lp: 86, tensi: "146/101" },
  { nama: "Kami", usia: 51, bb: 81, tb: 155, lp: 105, tensi: "110/82" },
  { nama: "Murini", usia: 58, bb: 36, tb: 152, lp: 65, tensi: "115/66" },
  { nama: "Sulastri", usia: 75, bb: 37, tb: 145, lp: 70, tensi: "150/95" },
  { nama: "Tinah", usia: 68, bb: 54, tb: 140, lp: 67, tensi: "127/60" },
  { nama: "Siti Muryat", usia: 63, bb: 78, tb: 140, lp: 91, tensi: "170/99" },
  { nama: "Sugiarti", usia: 64, bb: 47.7, tb: 176, lp: 80, tensi: "165/89" },
  { nama: "Dosah", usia: 67, bb: 42.3, tb: 145, lp: 81, tensi: "146/82" },
  { nama: "Eri", usia: 65, bb: 73.7, tb: 148, lp: 101, tensi: "139/86" },
  { nama: "Carmai", usia: 80, bb: 35, tb: 144, lp: 68, tensi: "112/82" },
  { nama: "Carmiah", usia: 60, bb: 48.1, tb: 148, lp: 74, tensi: "127/73" },
  { nama: "Marryeh", usia: 70, bb: 49.5, tb: 146, lp: 78, tensi: "125/63" },
  { nama: "Warryati", usia: 73, bb: 34, tb: 135, lp: 61, tensi: "138/72" },
  { nama: "Kastirah", usia: 57, bb: 53, tb: 142, lp: 86, tensi: "148/109" },
  { nama: "Tinahri", usia: 67, bb: 51, tb: 139, lp: 83, tensi: "140/98" },
  { nama: "Sasnoh", usia: 66, bb: 42, tb: 136, lp: 78, tensi: "132/97" },
  { nama: "Murijah", usia: 68, bb: 75, tb: 150, lp: 101, tensi: "172/113" },
  { nama: "Carmiah", usia: 70, bb: 43, tb: null, lp: 82, tensi: "134/63" },
  { nama: "Sriumum", usia: 55, bb: 50, tb: null, lp: 85, tensi: "121/77" },
  { nama: "Tutah", usia: 78, bb: 41.9, tb: 145, lp: 76, tensi: "165/90" },
  { nama: "Kasih", usia: 61, bb: 33.5, tb: 140, lp: 63, tensi: "100/65" },
  { nama: "Partiah", usia: 65, bb: 55, tb: 159, lp: 70, tensi: "125/68" },
  { nama: "Tikomet", usia: 78, bb: 40.6, tb: 153, lp: 68, tensi: "151/128" },
  { nama: "Sipon", usia: 77, bb: 42.5, tb: 138, lp: 75, tensi: "130/81" },
  { nama: "Riyah", usia: 61, bb: 52.4, tb: 164, lp: 83, tensi: "182/94" },
  { nama: "Sutinah", usia: 81, bb: 47.6, tb: 149, lp: 86, tensi: "169/82" },
  { nama: "Rusini", usia: 66, bb: 37.6, tb: 132, lp: 97, tensi: "160/98" },
  { nama: "Rumanah", usia: 61, bb: 43.9, tb: 146, lp: 82, tensi: "132/79" },
  { nama: "Subiyah", usia: 61, bb: 37, tb: 138, lp: 72, tensi: "150/88" },
  { nama: "Casmun", usia: 58, bb: 53, tb: 145, lp: 82, tensi: "166/89" },
  { nama: "Casmini", usia: 66, bb: 52, tb: 145, lp: 80, tensi: "161/88" },
  { nama: "Casm...", usia: 66, bb: 55, tb: null, lp: null, tensi: "178/90" },
  { nama: "Casmui", usia: 69, bb: 76, tb: null, lp: null, tensi: "127/63" },
  { nama: "Saton", usia: 62, bb: null, tb: null, lp: null, tensi: "139/80" },
  { nama: "Pondiyah", usia: 62, bb: null, tb: null, lp: null, tensi: "131/72" },
  { nama: "Ra'etan", usia: 78, bb: null, tb: null, lp: null, tensi: "119/68" },
  { nama: "Casmur", usia: 78, bb: 57.5, tb: 148, lp: null, tensi: null },
  { nama: "Muryati", nik: "3326075811690001", usia: 60, bb: 44.5, tb: 135, lp: null, tensi: null },
  { nama: "Kartini", usia: 61, bb: 66, tb: 148, lp: 86, tensi: "177/89" },
  { nama: "Sri Taat", usia: 60, bb: 57, tb: 140, lp: 85, tensi: null },
  { nama: "Salmah", usia: 77, bb: 61, tb: 145, lp: 104, tensi: null },
  { nama: "Suersah", usia: 79, bb: 29, tb: 138, lp: 75, tensi: null },
  { nama: "Dasuri", usia: 79, bb: 92.3, tb: 141, lp: 86, tensi: null },
  { nama: "Damuari", usia: 66, bb: 53.8, tb: 146, lp: 87, tensi: "129/74" },
  { nama: "Wahari", usia: 70, bb: 53, tb: 160, lp: 82, tensi: "134/88" },
  { nama: "Sundangan", usia: 83, bb: null, tb: null, lp: null, tensi: null },
  { nama: "Kaltum", nik: "3326075112590021", usia: 68, bb: 71, tb: 164, lp: 98, tensi: "155/88" },
  { nama: "Jumandroh", usia: 70, bb: null, tb: 136, lp: 87, tensi: "153/81" },
  { nama: "Kartiyani", usia: 64, bb: 49.5, tb: 146, lp: 85, tensi: "167/96" },
  { nama: "Suni Slamet", nik: "3326074306650041", usia: 60, bb: 62.1, tb: 142, lp: 88, tensi: "148/88" },
  { nama: "Sariyah", usia: 61, bb: 34.7, tb: 151, lp: 66, tensi: "122/78" },
  { nama: "Kasmari", usia: 92, bb: 27.7, tb: 142, lp: 63, tensi: "136/78" },
  { nama: "Wastri", usia: 76, bb: null, tb: null, lp: null, tensi: null },
  { nama: "Rianah", usia: 70, bb: 58.2, tb: null, lp: 67, tensi: "145/88" },
  { nama: "Danusri", usia: 49, bb: 47.3, tb: null, lp: 90, tensi: "111/69" },
  { nama: "Nolami", usia: 46, bb: 48, tb: 150, lp: 76, tensi: "110/68" },
  { nama: "Siti Rahati", usia: 46, bb: 45.8, tb: null, lp: 83, tensi: "148/83" },
  { nama: "Daumi", usia: 38, bb: 38, tb: 141, lp: 68, tensi: "122/66" },
  { nama: "Musarah", usia: 51, bb: 51.4, tb: 138, lp: 94, tensi: "131/68" },
  { nama: "Sikun", usia: 47, bb: 46.7, tb: 133, lp: 84, tensi: "107/71" },
];

// ============================================================================
// 7. DATA IBU HAMIL (10 IBU HAMIL) - Image 4
// ============================================================================
const IBU_HAMIL_DATA = [
  { nama: "Tiyan Handayani", status: "Hamil", pos: "Pos 2" },
  { nama: "Ayu Kumalasari", status: "Hamil", pos: "Pos 1" },
  { nama: "Kustikasari", status: "Hamil", pos: null },
  { nama: "Kartini", status: "Hamil", pos: null },
  { nama: "Ikah Sumiyati", status: "Hamil", pos: null },
  { nama: "Mei Larasati", status: "Hamil", pos: "Pos 3" },
  { nama: "Nur Halimah", status: "Hamil", pos: null },
  { nama: "Elviyah", status: "Hamil", pos: null },
  { nama: "Putri Sekarsari", status: "Hamil", pos: null },
  { nama: "Puji Lestari", status: "Hamil", pos: "Pos 1" },
];

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "posbunda",
  });

  try {
    console.log("1. Menyesuaikan skema tabel MySQL (hanya jika belum sesuai)...");
    const getColMap = async (tbl) => {
      const [cols] = await conn.query(`SHOW COLUMNS FROM \`${tbl}\``);
      return Object.fromEntries(cols.map((c) => [c.Field, c]));
    };

    const pCols = await getColMap("petugas_posyandu");
    const pAlters = [];
    if (!pCols.nik) pAlters.push("ADD COLUMN nik VARCHAR(30) NULL");
    if (!pCols.jabatan) pAlters.push("ADD COLUMN jabatan VARCHAR(100) NULL");
    if (pCols.profesi && pCols.profesi.Type.startsWith("enum")) {
      pAlters.push("MODIFY COLUMN profesi VARCHAR(50) NULL DEFAULT 'Kader Posyandu'");
    }
    if (pCols.no_hp && pCols.no_hp.Null === "NO") pAlters.push("MODIFY COLUMN no_hp VARCHAR(30) NULL");
    if (pCols.password && pCols.password.Null === "NO") pAlters.push("MODIFY COLUMN password VARCHAR(255) NULL");
    if (pCols.pos_tugas && pCols.pos_tugas.Null === "NO") pAlters.push("MODIFY COLUMN pos_tugas VARCHAR(100) NULL");
    if (pAlters.length) await conn.query(`ALTER TABLE petugas_posyandu ${pAlters.join(", ")}`);

    const rCols = await getColMap("remaja");
    const rAlters = [];
    if (!rCols.nik) rAlters.push("ADD COLUMN nik VARCHAR(30) NULL");
    if (!rCols.jenis_kelamin) rAlters.push("ADD COLUMN jenis_kelamin VARCHAR(10) NULL");
    if (!rCols.tgl_lahir) rAlters.push("ADD COLUMN tgl_lahir DATE NULL");
    if (!rCols.keterangan) rAlters.push("ADD COLUMN keterangan TEXT NULL");
    if (rAlters.length) await conn.query(`ALTER TABLE remaja ${rAlters.join(", ")}`);

    const dCols = await getColMap("dewasa");
    const dAlters = [];
    if (!dCols.tgl_lahir) dAlters.push("ADD COLUMN tgl_lahir DATE NULL");
    if (!dCols.lila) dAlters.push("ADD COLUMN lila DECIMAL(6,2) NULL");
    if (!dCols.keterangan) dAlters.push("ADD COLUMN keterangan TEXT NULL");
    if (dAlters.length) await conn.query(`ALTER TABLE dewasa ${dAlters.join(", ")}`);

    const iCols = await getColMap("ibu");
    const iAlters = [];
    if (iCols.nik && iCols.nik.Null === "NO") iAlters.push("MODIFY COLUMN nik VARCHAR(30) NULL");
    if (iCols.usia && iCols.usia.Null === "NO") iAlters.push("MODIFY COLUMN usia INT NULL");
    if (iAlters.length) await conn.query(`ALTER TABLE ibu ${iAlters.join(", ")}`);

    const uCols = await getColMap("users_mobile");
    const uAlters = [];
    if (uCols.alamat && uCols.alamat.Null === "NO") uAlters.push("MODIFY COLUMN alamat VARCHAR(255) NULL");
    if (uCols.password && uCols.password.Null === "NO") uAlters.push("MODIFY COLUMN password VARCHAR(255) NULL");
    if (uCols.no_hp && uCols.no_hp.Type === "varchar(15)") uAlters.push("MODIFY COLUMN no_hp VARCHAR(30) NULL");
    if (uAlters.length) await conn.query(`ALTER TABLE users_mobile ${uAlters.join(", ")}`);

    const imCols = await getColMap("imunisasi");
    if (imCols.balitaId && imCols.balitaId.Null === "NO") {
      await conn.query(`ALTER TABLE imunisasi MODIFY COLUMN balitaId INT NULL`);
    }

    console.log("2. Membersihkan data lama agar sesuai 100% dengan data asli...");
    await conn.query(`SET FOREIGN_KEY_CHECKS = 0`);
    await conn.query(`TRUNCATE TABLE pertumbuhan`);
    await conn.query(`TRUNCATE TABLE balita`);
    await conn.query(`TRUNCATE TABLE tk_paud`);
    await conn.query(`TRUNCATE TABLE remaja`);
    await conn.query(`TRUNCATE TABLE dewasa`);
    await conn.query(`TRUNCATE TABLE lansia`);
    await conn.query(`TRUNCATE TABLE ibu`);
    await conn.query(`TRUNCATE TABLE users_mobile`);
    await conn.query(`TRUNCATE TABLE petugas_posyandu`);
    await conn.query(`SET FOREIGN_KEY_CHECKS = 1`);

    console.log("3. Memasukkan 37 Kader Posyandu Desa Pedawang (Pos 1 - Pos 8)...");
    const defaultPwd = hashPassword("123456");
    const posToPetugasId = {};
    for (const k of KADER_DATA) {
      const [res] = await conn.query(
        `INSERT INTO petugas_posyandu (nama_lengkap, nik, profesi, jabatan, no_hp, password, pos_tugas, status_aktif)
         VALUES (?, ?, 'Kader Posyandu', 'Kader', '', ?, ?, 1)`,
        [k.nama, k.nik, defaultPwd, k.pos],
      );
      if (!posToPetugasId[k.pos]) {
        posToPetugasId[k.pos] = res.insertId;
      }
    }

    console.log("4. Memasukkan Data Orang Tua (users_mobile)...");
    const parentNameToId = {};
    const allParentEntries = [
      ...BALITA_DATA.filter((b) => b.ortu).map((b) => ({
        nama: b.ortu,
        alamat: b.alamat || `Desa Pedawang (${b.pos})`,
      })),
      ...TK_PAUD_DATA.filter((t) => t.nama_orang_tua).map((t) => ({
        nama: t.nama_orang_tua,
        alamat: t.alamat || "Dk. Sonto, Desa Pedawang (Pos 8)",
      })),
    ];

    for (const p of allParentEntries) {
      const key = p.nama.trim().toLowerCase();
      if (parentNameToId[key]) continue;
      const [res] = await conn.query(
        `INSERT INTO users_mobile (nama_lengkap, alamat, password, no_hp) VALUES (?, ?, ?, ?)`,
        [p.nama.trim(), p.alamat, defaultPwd, "-"],
      );
      parentNameToId[key] = res.insertId;
    }

    console.log("5. Memasukkan 177 Data Balita & Catatan Pertumbuhan (Pos 1 - Pos 8)...");
    let pertumbuhanCount = 0;
    const tanggalUkur = "2026-11-15";
    for (const b of BALITA_DATA) {
      const petugasId = posToPetugasId[b.pos] || null;
      const userMobileId = b.ortu ? parentNameToId[b.ortu.trim().toLowerCase()] || null : null;
      const umur = calcUmurTeks(b.tglLahir);
      const jk = b.jk || null; // 'L' or 'F'
      const jkStr = jk === "F" ? "P" : jk === "L" ? "L" : null;
      const alamat = b.alamat || `Desa Pedawang (${b.pos})`;

      const [res] = await conn.query(
        `INSERT INTO balita (user_mobile_id, petugas_id, nama, nik, jenisKelamin, jenis_kelamin, tglLahir, umur, namaIbu, alamat, lila)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userMobileId,
          petugasId,
          b.nama,
          b.nik || null,
          jk,
          jkStr,
          b.tglLahir || null,
          umur,
          b.ortu || null,
          alamat,
          b.lila ?? null,
        ],
      );
      const balitaId = res.insertId;

      const hasMeasurement =
        b.bb != null || b.tb != null || b.lk != null || b.lila != null;
      if (hasMeasurement) {
        await conn.query(
          `INSERT INTO pertumbuhan (balitaId, namaBalita, tanggal, berat, tinggi, lingkarKepala, lila)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            balitaId,
            b.nama,
            tanggalUkur,
            b.bb ?? 0,
            b.tb ?? 0,
            b.lk ?? null,
            b.lila ?? null,
          ],
        );
        pertumbuhanCount++;
      }
    }

    console.log("6. Memasukkan 3 Data TK / PAUD (Prasekolah Dk. Sonto)...");
    for (const t of TK_PAUD_DATA) {
      await conn.query(
        `INSERT INTO tk_paud (nama, nik, jenis_kelamin, tgl_lahir, umur, jenjang, nama_sekolah, nama_orang_tua, alamat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.nama,
          t.nik,
          t.jk,
          t.tgl_lahir,
          calcUmurTeks(t.tgl_lahir),
          t.jenjang,
          t.nama_sekolah,
          t.nama_orang_tua,
          t.alamat,
        ],
      );
    }

    console.log("7. Memasukkan 27 Data Remaja (1-14 CSV + 15-27 Pemeriksaan)...");
    for (const r of REMAJA_DATA) {
      const usia = r.tgl_lahir ? calcAgeYears(r.tgl_lahir) : null;
      await conn.query(
        `INSERT INTO remaja (nama, nik, jenis_kelamin, tgl_lahir, jenjang_sekolah, usia, tb, bb, tensi, lp, lla, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.nama,
          r.nik || null,
          r.jk || null,
          r.tgl_lahir || null,
          r.jenjang || null,
          usia,
          r.tb ?? null,
          r.bb ?? null,
          r.tensi || null,
          r.lp ?? null,
          r.lla ?? null,
          r.keterangan || null,
        ],
      );
    }

    console.log("8. Memasukkan 72 Data Dewasa...");
    for (const d of DEWASA_DATA) {
      const usia = d.usia ?? (d.tgl_lahir ? calcAgeYears(d.tgl_lahir) : null);
      await conn.query(
        `INSERT INTO dewasa (nama, nik, tgl_lahir, usia, jenis_kelamin, bb, tb, lila, lp, tensi, alamat, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          d.nama,
          d.nik || null,
          d.tgl_lahir || null,
          usia,
          d.jk || "P",
          d.bb ?? null,
          d.tb ?? null,
          d.lila ?? null,
          d.lp ?? null,
          d.tensi || null,
          d.alamat || "Desa Pedawang",
          d.keterangan || null,
        ],
      );
    }

    console.log("9. Memasukkan 67 Data Lansia (November Lengkap 1-67)...");
    for (const l of LANSIA_DATA) {
      await conn.query(
        `INSERT INTO lansia (nama, nik, usia, alamat, bb, tb, lp, tensi)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          l.nama,
          l.nik || null,
          l.usia ?? null,
          "Desa Pedawang",
          l.bb ?? null,
          l.tb ?? null,
          l.lp ?? null,
          l.tensi || null,
        ],
      );
    }

    console.log("10. Memasukkan 10 Data Ibu Hamil...");
    for (const i of IBU_HAMIL_DATA) {
      const petugasId = i.pos ? posToPetugasId[i.pos] || null : null;
      await conn.query(
        `INSERT INTO ibu (nama, nik, usia, status, hpht, noHp, petugas_id)
         VALUES (?, NULL, NULL, ?, NULL, NULL, ?)`,
        [i.nama, i.status, petugasId],
      );
    }

    console.log("\n✅ SELESAI! Ringkasan data yang dimasukkan:");
    console.log(`- Kader / Petugas Posyandu : ${KADER_DATA.length}`);
    console.log(`- Orang Tua (users_mobile) : ${Object.keys(parentNameToId).length}`);
    console.log(`- Data Balita (Pos 1-8)    : ${BALITA_DATA.length}`);
    console.log(`- Data Pertumbuhan Balita  : ${pertumbuhanCount}`);
    console.log(`- Data TK / PAUD           : ${TK_PAUD_DATA.length}`);
    console.log(`- Data Remaja              : ${REMAJA_DATA.length}`);
    console.log(`- Data Dewasa              : ${DEWASA_DATA.length}`);
    console.log(`- Data Lansia              : ${LANSIA_DATA.length}`);
    console.log(`- Data Ibu Hamil           : ${IBU_HAMIL_DATA.length}`);
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error("❌ Gagal seed data:", err);
  process.exit(1);
});
