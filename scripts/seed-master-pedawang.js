const mysql = require("mysql2/promise");
const { randomBytes, scryptSync } = require("crypto");

function hashPassword(plain) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(plain, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

function parseDMYorYMD(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  // YYYY-MM-DD
  let y, m, d;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    [y, m, d] = s.split("-").map(Number);
  } else if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
    [d, m, y] = s.split("-").map(Number);
  } else {
    return null;
  }
  // Handle invalid leap-day typo like 29-02-2026 -> clamp/fix safely
  const test = new Date(Date.UTC(y, m - 1, d));
  if (
    test.getUTCFullYear() !== y ||
    test.getUTCMonth() !== m - 1 ||
    test.getUTCDate() !== d
  ) {
    // e.g. 2026-02-29 -> 2026-02-09 (Abimanyu NIK 090226) or 2026-02-28
    if (y === 2026 && m === 2 && d === 29) {
      d = 9;
    } else {
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      d = Math.min(d, lastDay);
    }
  }
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function extractFromNik(nik) {
  if (!nik) return { jk: null, tgl: null };
  const s = String(nik).replace(/\D/g, "");
  if (s.length !== 16) return { jk: null, tgl: null };
  let dd = parseInt(s.slice(6, 8), 10);
  const mm = parseInt(s.slice(8, 10), 10);
  const yy = parseInt(s.slice(10, 12), 10);
  let jk = "L";
  if (dd > 40) {
    jk = "P";
    dd -= 40;
  }
  if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return { jk, tgl: null };
  const year = yy <= 26 ? 2000 + yy : 1900 + yy;
  const test = new Date(Date.UTC(year, mm - 1, dd));
  if (
    test.getUTCFullYear() !== year ||
    test.getUTCMonth() !== mm - 1 ||
    test.getUTCDate() !== dd
  ) {
    return { jk, tgl: null };
  }
  const tgl = `${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  return { jk, tgl };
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

function inferJenjang(usia) {
  if (usia == null) return null;
  if (usia <= 12) return "SD";
  if (usia <= 15) return "SMP";
  if (usia <= 18) return "SMA/SMK";
  return "Lainnya";
}

function parseCsvLines(text) {
  const lines = text.trim().split(/\r?\n/);
  const rows = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cols.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    rows.push(cols);
  }
  return rows;
}

function toNum(v) {
  if (v === undefined || v === null || String(v).trim() === "") return null;
  const n = Number(String(v).replace(",", "."));
  return isNaN(n) ? null : n;
}

// ============================================================================
// RAW 9-SHEET MASTER DATA DESA PEDAWANG (672 ROWS TOTAL)
// ============================================================================

const BALITA_CSV = `
1,POS 1,Arsenio Hengkara,,,,16,103,19,50,DATA BALITA DESA PEDAWANG.pdf
2,POS 1,Niken Azalia Prameswari,,,,11.5,88,14,47,DATA BALITA DESA PEDAWANG.pdf
3,POS 1,Alzena Zea Al Mahira,P,22-04-2026,3326076204260002,7.9,67,15,43,DATA BALITA DESA PEDAWANG.pdf
4,POS 1,Kanaya Citra Adzkia,P,04-06-2025,3326074406250001,8.6,71,13,49,DATA BALITA DESA PEDAWANG.pdf
5,POS 1,Anaya Mayla Faizah,P,28-02-2025,3326076802250001,11,84,14,45,DATA BALITA DESA PEDAWANG.pdf
6,POS 1,Kenzio Pahlevi Mahardika,L,13-07-2023,332607130723,17,96,17,51,DATA BALITA DESA PEDAWANG.pdf
7,POS 1,M. Aibnu Rizqi Al-Fatih,L,26-05-2022,332607260522,15,99,15,48,DATA BALITA DESA PEDAWANG.pdf
8,POS 1,Aksel,,,,20,118,16,50,DATA BALITA DESA PEDAWANG.pdf
9,POS 1,Ayudisa Nayumi Kamaliya,P,27-09-2026,,4.8,55,13,37,DATA BALITA DESA PEDAWANG.pdf
10,POS 1,Fiola Zivana Athalla,P,11-12-2022,3326075112220001,16,100,16,50,DATA BALITA DESA PEDAWANG.pdf
11,POS 1,Anisa Ramadhani Saputri,P,16-04-2025,3326075604250002,10.5,75,14,46,DATA BALITA DESA PEDAWANG.pdf
12,POS 1,Amira Nur Asyifah,P,05-07-2026,3326074507260001,8,64,14,40,DATA BALITA DESA PEDAWANG.pdf
13,POS 1,Clarissa,P,25-09-2024,3326076509240001,12,81,16,47,DATA BALITA DESA PEDAWANG.pdf
14,POS 1,Davindra Aznan Mauza,L,10-07-2024,332607100724000,12,83,13,50,DATA BALITA DESA PEDAWANG.pdf
15,POS 1,Hunza Nindra Karima,P,22-05-2026,,8.5,65,15,46,DATA BALITA DESA PEDAWANG.pdf
16,POS 1,Arshaka Kenzo Davindra,L,27-06-2026,3326072706260001,6.6,58,14,40,DATA BALITA DESA PEDAWANG.pdf
17,POS 1,M. Zayyan Athallah,L,08-12-2025,3326070812250001,9.5,78,14.5,45,DATA BALITA DESA PEDAWANG.pdf; data anak balita 4.jpeg
18,POS 1,Adifa Ashalina Putri,P,14-01-2024,3326077006250003,13,85.5,16,47,DATA BALITA DESA PEDAWANG.pdf
19,POS 1,M. Arda Rosyid,L,09-07-2025,3326070907250001,9.5,74,15,46,DATA BALITA DESA PEDAWANG.pdf; data anak balita 4.jpeg
20,POS 1,Abimanyu Gading Giandra,L,29-02-2026,3326070902260002,9,72,13,43,DATA BALITA DESA PEDAWANG.pdf
21,POS 1,Alaric Arya Lausmana,L,20-10-2025,3326072010250001,9.5,73,14,46,DATA BALITA DESA PEDAWANG.pdf
22,POS 2,Aila Arabella Hermawati,,,,11.4,92,15,48,DATA BALITA DESA PEDAWANG.pdf
23,POS 2,Reynand Malik Pradipta,,,,12.2,90,16,50,DATA BALITA DESA PEDAWANG.pdf
24,POS 2,Devin Zikdhi Andra,,,,11,90,16,51,DATA BALITA DESA PEDAWANG.pdf
25,POS 2,Ahmad Furqon Alfarizi,,,,20.8,108,24,54,DATA BALITA DESA PEDAWANG.pdf
26,POS 2,M. Afzal Fatian,,,,9.6,92,14,49,DATA BALITA DESA PEDAWANG.pdf
27,POS 2,Alisa Raihana Humaira,,,,14,99,16,51,DATA BALITA DESA PEDAWANG.pdf
28,POS 2,Mahdi Zaini Haq,,,,18,109,18,49,DATA BALITA DESA PEDAWANG.pdf
29,POS 2,Ahmad Irfan Ubayu,,,,13.9,105,15,49,DATA BALITA DESA PEDAWANG.pdf
30,POS 2,Anfield Ahmad Zulkarnain,,,,9.5,77,15,49,DATA BALITA DESA PEDAWANG.pdf
31,POS 2,Dafiq Ziofan Syahriza,,,,8,68,15,45,DATA BALITA DESA PEDAWANG.pdf
32,POS 2,Nathan Altaf K,,,,10,78,18,44,DATA BALITA DESA PEDAWANG.pdf
33,POS 2,Abqori Gafi Saputta,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
34,POS 2,Desta Egi Widodo,,,,15.6,104,15,50,DATA BALITA DESA PEDAWANG.pdf
35,POS 2,Rania Azzahra Khairunnisa,,,,7,64,14,41,DATA BALITA DESA PEDAWANG.pdf
36,POS 2,Raveline Septanala Arrinta,,,,3.1,49,9,35,DATA BALITA DESA PEDAWANG.pdf
37,POS 3,Zea Fathina Kayra,,10-03-2021,3326065005210004,,,,,DATA BALITA DESA PEDAWANG.pdf
38,POS 3,Naira Salwa Azzahra,,23-02-2022,3326076302220002,16.9,103,17,52,DATA BALITA DESA PEDAWANG.pdf
39,POS 3,Hanafi Farel Al Athar,,06-07-2021,3326070607210001,22,111,18,52,DATA BALITA DESA PEDAWANG.pdf
40,POS 3,Elshanum Sheris Anya,,01-10-2023,3326074402250001,,,,,DATA BALITA DESA PEDAWANG.pdf
41,POS 3,M. Salafi Pamungkas,,05-09-2023,3326070509230002,16,96,17,51,DATA BALITA DESA PEDAWANG.pdf
42,POS 3,M. Al Fatin Ramadhan,,18-04-2022,3326071804220002,13.4,,13,52,DATA BALITA DESA PEDAWANG.pdf
43,POS 3,Belvaria Elsabira Almahira,,28-05-2023,3326076805230001,14.8,99,17,49,DATA BALITA DESA PEDAWANG.pdf
44,POS 3,Davindra Ryuga A,,07-09-2025,3326070709250001,9.2,76,16,47,DATA BALITA DESA PEDAWANG.pdf
45,POS 3,M. Denzi,,21-09-2025,,8.9,100,14,47,DATA BALITA DESA PEDAWANG.pdf
46,POS 3,Arina Embun Wibowo,,04-02-2023,3326074002230001,,,,,DATA BALITA DESA PEDAWANG.pdf
47,POS 3,M. Fatan Melviano,,09-05-2022,3326070905220001,12.6,99,14.5,48,DATA BALITA DESA PEDAWANG.pdf
48,POS 3,Prameswari Zayana Wisnu,,19-04-2023,3326075904230001,14.4,99,16.5,49,DATA BALITA DESA PEDAWANG.pdf
49,POS 3,Munaya Baheera,,19-09-2024,3326075909240001,,,,,DATA BALITA DESA PEDAWANG.pdf
50,POS 3,Kian Davindra Pranadipta,,20-05-2023,3326073005230001,,,,,DATA BALITA DESA PEDAWANG.pdf
51,POS 3,Diandra Vania Daniswara,,12-06-2023,3326075206230001,13.7,95,17,48,DATA BALITA DESA PEDAWANG.pdf
52,POS 3,Bima Bagas,,08-09-2025,,10,74,16.5,46,DATA BALITA DESA PEDAWANG.pdf
53,POS 3,Nagiya Jazlin Almafaza,,12-02-2024,3326075202240001,,,,,DATA BALITA DESA PEDAWANG.pdf
54,POS 3,Satya Deska Aditya,,11-02-2023,3326071102230003,,,,,DATA BALITA DESA PEDAWANG.pdf
55,POS 3,Shava Kalista Putri Adreena,,04-11-2023,3326134511230002,,,,,DATA BALITA DESA PEDAWANG.pdf
56,POS 3,Adiva Arsila Safina,,04-12-2021,3326074412210001,,,,,DATA BALITA DESA PEDAWANG.pdf
57,POS 3,Atha Hafizh Fatailah,,15-03-2022,3326071503220001,16.5,104,16,51,DATA BALITA DESA PEDAWANG.pdf
58,POS 3,Arumi Mahera,,15-04-2022,3326075504220001,14.8,103,16,49,DATA BALITA DESA PEDAWANG.pdf
59,POS 3,Givari Syafi Muzaki,,21-09-2023,3326072109230001,,,,,DATA BALITA DESA PEDAWANG.pdf
60,POS 3,M. Rayan Al Akhtar,,03-08-2022,3326070308220002,,,,,DATA BALITA DESA PEDAWANG.pdf
61,POS 3,Gita Dinara Nasya,,19-11-2023,3326075911230001,,,,,DATA BALITA DESA PEDAWANG.pdf
62,POS 3,Restu Indah Kumalasari,,25-01-2023,3326076501230002,,,,,DATA BALITA DESA PEDAWANG.pdf
63,POS 3,Kirana Almahira,,23-06-2022,3326076306220002,14.5,99.6,15,51,DATA BALITA DESA PEDAWANG.pdf
64,POS 3,Galih Bayu Aji,,24-04-2024,3326072402240001,,,,,DATA BALITA DESA PEDAWANG.pdf
65,POS 3,Fara Nisha Amanda,,03-02-2023,3326074302230002,,,,,DATA BALITA DESA PEDAWANG.pdf
66,POS 3,M. Uwais Al Qorri,,09-04-2024,3326070904240002,,,,,DATA BALITA DESA PEDAWANG.pdf
67,POS 3,Arkana Kenan Sadafi,,14-11-2024,3326071411240001,9.9,80.5,16,48,DATA BALITA DESA PEDAWANG.pdf
68,POS 3,M. Daniel Al Faro,,29-11-2021,3326072911210003,15.7,103,15,50,DATA BALITA DESA PEDAWANG.pdf
69,POS 3,M. Reyndra Ardhana,,18-06-2025,3326071806250007,10,75,16,48,DATA BALITA DESA PEDAWANG.pdf
70,POS 3,Nadif Abqori Pranaja,,09-11-2021,3326070911210001,19.6,107,16,51,DATA BALITA DESA PEDAWANG.pdf
71,POS 3,Livia Maureen Juandi,,15-05-2021,3326074505210004,15.1,102,15,50,DATA BALITA DESA PEDAWANG.pdf
72,POS 3,Arcelio Zafier,,02-11-2024,3326070211240002,9.3,81,14,48,DATA BALITA DESA PEDAWANG.pdf
73,POS 3,Nazila Mezura,,09-11-2024,3326074911240001,11.1,85,15,48,DATA BALITA DESA PEDAWANG.pdf
74,POS 3,Ara Sheza Lafatun Nisa,,27-12-2024,3326072712240002,9.8,76,15,47,DATA BALITA DESA PEDAWANG.pdf
75,POS 3,M. Bilal Al Fatin,,11-09-2023,3326071109230001,,,,,DATA BALITA DESA PEDAWANG.pdf
76,POS 3,Rasya Armito K.,,28-11-2024,,,,,,DATA BALITA DESA PEDAWANG.pdf
77,POS 3,Argantara Prasetio,,23-02-2025,3326072302250001,,,,,DATA BALITA DESA PEDAWANG.pdf
78,POS 3,Kenzi Algaizan,,21-04-2025,3326072104250004,10,79,15.5,48,DATA BALITA DESA PEDAWANG.pdf
79,POS 3,Nehan Aksa B.,,21-04-2025,3326072104250006,,,,,DATA BALITA DESA PEDAWANG.pdf
80,POS 3,Aluna Freeya Nadifa,,16-07-2025,3326075607250001,10,77,15,49,DATA BALITA DESA PEDAWANG.pdf
81,POS 3,M. Kaafi Sarkara Azza,,02-07-2025,3326070207250002,8.7,77.5,14,47,DATA BALITA DESA PEDAWANG.pdf
82,POS 3,Javas Rigana Sabit,,13-10-2023,3326071310230002,15,100,16,50,DATA BALITA DESA PEDAWANG.pdf
83,POS 3,Gina Agata Ayara,,12-11-2025,3326075211250001,8.1,71,,,DATA BALITA DESA PEDAWANG.pdf
84,POS 3,A. Gibran Arsya A.,,22-04-2025,3326132204250001,,,,,DATA BALITA DESA PEDAWANG.pdf
85,POS 3,Alisha Mikaila Aprilia,,24-04-2026,,7,64,16,42,DATA BALITA DESA PEDAWANG.pdf
86,POS 3,Ibnu Rijal Husaini,,01-08-2026,3326070108260001,,,,,DATA BALITA DESA PEDAWANG.pdf
87,POS 3,Rey Saka Arkatama,,03-03-2026,,,,,,DATA BALITA DESA PEDAWANG.pdf
88,POS 3,Mahreen Viona Putri,,08-08-2026,,5.5,58,13,39,DATA BALITA DESA PEDAWANG.pdf
89,POS 3,Andra Riki Wijaya,,03-07-2026,,6.4,61,14,41,DATA BALITA DESA PEDAWANG.pdf
90,POS 3,Arsaka Pradipta Zauqi,,,,6.8,57,15,40,DATA BALITA DESA PEDAWANG.pdf
91,POS 3,Kiara Alresya Zevanya,,30-07-2026,,7.4,60,15,40,DATA BALITA DESA PEDAWANG.pdf
92,POS 3,Elmeira Nafa Hasna,,08-09-2026,,5.1,53,13,38,DATA BALITA DESA PEDAWANG.pdf
93,POS 3,Zihanka Abizeve Giani,,19-09-2026,,5.6,55,14,39,DATA BALITA DESA PEDAWANG.pdf
94,POS 4,Attaya Ainun Nasya,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
95,POS 4,Gerred Elvan Ibrahim,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
96,POS 4,Arshad Sabilul Nafis,,,,15.1,103,16,50,DATA BALITA DESA PEDAWANG.pdf
97,POS 4,Harun Arrasyid,,,,12.5,96,15.5,50,DATA BALITA DESA PEDAWANG.pdf
98,POS 4,Aurelia Almasyara,,,,11.6,87,17,49,DATA BALITA DESA PEDAWANG.pdf
99,POS 4,Fatania Safira,,,,12.6,91,17,48,DATA BALITA DESA PEDAWANG.pdf
100,POS 4,Muhammad Raditya Zaidan,,,,12.2,84,18,49,DATA BALITA DESA PEDAWANG.pdf
101,POS 4,Eka Sabrina,,,,9,81,16,48,DATA BALITA DESA PEDAWANG.pdf
102,POS 4,Muhammad Adriansyah,,,,9.8,77,17,46,DATA BALITA DESA PEDAWANG.pdf
103,POS 5,Hafizah Humaira,,,,20.2,112,21,49,DATA BALITA DESA PEDAWANG.pdf
104,POS 5,Naufal Syahreza,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
105,POS 5,Keenan Hanif Khairullah,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
106,POS 5,Farah Nurul Aulia,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
107,POS 5,M. Alvarendra Melviano,,,,13.5,95.7,18,49,DATA BALITA DESA PEDAWANG.pdf
108,POS 5,Elsava Adriyani,,,,14.4,103.7,17,51,DATA BALITA DESA PEDAWANG.pdf
109,POS 5,Alinda Pratiwi,,,,9.8,84.7,15,47,DATA BALITA DESA PEDAWANG.pdf
110,POS 5,Syafid Firmansyah,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
111,POS 5,Sindi Qinanti,,,,13.9,98.7,18,50,DATA BALITA DESA PEDAWANG.pdf
112,POS 5,A. Abizar Muttaqin,,,,9.2,84.7,14,48,DATA BALITA DESA PEDAWANG.pdf
113,POS 5,Annasya Adrina Saila,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
114,POS 5,M. Azriel Alvaro,,,,11.2,78.7,17,48,DATA BALITA DESA PEDAWANG.pdf
115,POS 6,Elena Giska P,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
116,POS 6,M. Miftahul F.,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
117,POS 6,Dava Adarli,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
118,POS 6,Zoya Ramadhani,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
119,POS 6,M. Ali Jabar,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
120,POS 6,Nasya Sabrina A.,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
121,POS 6,M. Daffa Alfareza R.,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
122,POS 6,Fatimah Nur Safitri,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
123,POS 6,Arsandi Fahrul Zaidan,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
124,POS 6,Elmisa Berliana A,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
125,POS 6,Dhevin Virendra,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
126,POS 6,Khauren Viona,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
127,POS 6,Raka Jaya Laksono,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
128,POS 6,Alfarenda Kenzie R.,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
129,POS 6,M. Abbas,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
130,POS 6,Almira Hanum,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
131,POS 6,Alesha Afsin P.,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
132,POS 6,Nadiva Khairin F.,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
133,POS 6,Shofiatul Aulia,,,,10.7,87,14,46,DATA BALITA DESA PEDAWANG.pdf
134,POS 6,Ahmad Faisal,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
135,POS 6,Aurelia Salsabila Putri,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
136,POS 6,Zayyan Arkan Farzani,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
137,POS 6,Narendra Atharazka,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
138,POS 6,Laelatul Sabian,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
139,POS 6,Bismantaka A,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
140,POS 6,Rama Nurfadila,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
141,POS 6,Raynella Freya Azqiara,,,,10.6,82,13,48,DATA BALITA DESA PEDAWANG.pdf
142,POS 6,Maezura Niskalarumi,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
143,POS 6,Sakha Zayyan Elrumi,,,,10.2,,,48,DATA BALITA DESA PEDAWANG.pdf
144,POS 6,Rajendra Bhama A.,,,,8.9,75,14,48,DATA BALITA DESA PEDAWANG.pdf
145,POS 6,Hannah Aghniya Ramadhani,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
146,POS 6,Mahmada Afifah,,,,10,81,16,46,DATA BALITA DESA PEDAWANG.pdf
147,POS 6,Felicia Kayla Sabrina,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
148,POS 6,Albiru Four Kalimasada,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
149,POS 6,Nimas Aghnia Sanjaya,,,,7.2,,14,43,DATA BALITA DESA PEDAWANG.pdf
150,POS 6,Manarul Hidayat,,,,8.8,74,15,47,DATA BALITA DESA PEDAWANG.pdf
151,POS 6,Zavia Walvarendra,,,,8.5,70,14,45,DATA BALITA DESA PEDAWANG.pdf
152,POS 7,Aisyah Kayla Putri,,,,16.4,112,18,51,DATA BALITA DESA PEDAWANG.pdf
153,POS 7,Agus Pudjo Rahardjo,,,,12.4,94,15,49,DATA BALITA DESA PEDAWANG.pdf
154,POS 7,Arjuna Farhan Ibrahim,,,,16.1,103,18,51,DATA BALITA DESA PEDAWANG.pdf
155,POS 7,Alesha Ghina Hasna,,,,11.45,89,15,47,DATA BALITA DESA PEDAWANG.pdf
156,POS 7,Ali Pasha,,,,13.1,97,14,49,DATA BALITA DESA PEDAWANG.pdf
157,POS 7,David Alfarizy,,,,16.2,100,15,50,DATA BALITA DESA PEDAWANG.pdf
158,POS 7,Elkan Sauqy Umbara,,,,15.25,96,14,53,DATA BALITA DESA PEDAWANG.pdf
159,POS 7,Jasmin Baheera,,,,11.45,89,15,46.5,DATA BALITA DESA PEDAWANG.pdf
160,POS 7,Meisya Rezkia S.,,,,9.8,84,14,48,DATA BALITA DESA PEDAWANG.pdf
161,POS 7,Niken Larasati,,,,18.9,112,19,51,DATA BALITA DESA PEDAWANG.pdf
162,POS 7,M. Daffa,,,,13.6,106,15,50,DATA BALITA DESA PEDAWANG.pdf
163,POS 7,M. Hasbi Arzaki,,,,13.1,99,16,49,DATA BALITA DESA PEDAWANG.pdf
164,POS 7,M. Akhyar Mirza,,,,14.2,98,17,48,DATA BALITA DESA PEDAWANG.pdf
165,POS 7,M. Fillio Rafisky H.,,,,13,99,14,51,DATA BALITA DESA PEDAWANG.pdf
166,POS 7,M. Aknan Habibi,,,,10.5,85,15,47,DATA BALITA DESA PEDAWANG.pdf
167,POS 7,Shaquile Ghafi,,,,,,,,DATA BALITA DESA PEDAWANG.pdf
168,POS 7,Felisha Ilvira S.,,,,8.7,75,14,46,DATA BALITA DESA PEDAWANG.pdf
169,POS 7,Elziro Zronathan A.,,,,13,82,16,48,DATA BALITA DESA PEDAWANG.pdf
170,POS 7,Gendhis Camella Azkayra,,,,4.1,52,10,36.4,DATA BALITA DESA PEDAWANG.pdf
171,POS 8,Anisa Tiara Putri,P,,,,,,,DATA BALITA DESA PEDAWANG.pdf
172,POS 8,Erina Resyakila,P,11-02-2023,3326075103230001,13.2,94,15,46,DATA BALITA DESA PEDAWANG.pdf
173,POS 8,Abiyaz Azka Alfarizqi,L,19-09-2022,3326071909220001,,,,,DATA BALITA DESA PEDAWANG.pdf
174,POS 8,Muhammad Rasya Virendra,L,10-03-2024,3326071003240001,10,83,15,47,DATA BALITA DESA PEDAWANG.pdf
175,POS 8,Mahesa Revan Kenji Atharis,L,27-04-2024,3326072704240001,10,,,,DATA BALITA DESA PEDAWANG.pdf
176,POS 8,Kikanaya Arsyilla Fitriani,P,28-05-2024,,10.5,86,15.5,48,DATA BALITA DESA PEDAWANG.pdf
177,POS 8,Gendis Arum,P,22-07-2024,3326076207240001,11.3,86,14,45.5,DATA BALITA DESA PEDAWANG.pdf
178,RT 02,M. Abhizar Atalla,L,03-12-2021,3326070312210002,,,,,data anak balita.jpeg
179,RT 02,Robi Anggara,L,05-01-2022,3326070501220002,,,,,data anak balita.jpeg
180,RT 02,Elvandra Zayyan Saputra,L,13-07-2024,,,,,,data anak balita.jpeg
181,RT 02,Aghnia Kinan Arifi,P,12-07-2025,3326075207250001,,,,,data anak balita.jpeg
182,RT 02,Yasid Atharrazken Alar,L,22-09-2022,332612220922,,,,,data anak balita.jpeg
183,RT 02,M. Faiz Raya Danendra,L,02-05-2022,332607020522000,,,,,data anak balita.jpeg
184,RT 02,Zhati Rayyanka Hafuza,L,06-01-2024,3326070801240001,,,,,data anak balita.jpeg
185,Balita 2,Ahmad Dhepin Rapansyah,L,27-04-2022,3326072704220003,,,,,data anak balita 2.jpeg
186,Balita 2,Ryuga Zayn Ramazan,L,03-03-2025,3326070303250001,,,,,data anak balita 2.jpeg
187,Balita 2,Hista Rifatul Hilwa,P,05-10-2022,3326074510220003,,,,,data anak balita 2.jpeg
188,Balita 2,Erina Hilya Hazafarin,P,01-02-2023,3326074102230001,,,,,data anak balita 2.jpeg
189,Balita 2,Indah Nur Rohmah,P,01-10-2025,,,,,,data anak balita 2.jpeg
190,Balita 2,Chiya Falisha Namazin,P,11-07-2024,3326075107240001,,,,,data anak balita 2.jpeg
191,Balita 2,Alisha Meydita,P,25-05-2023,332607650523000,,,,,data anak balita 2.jpeg
192,Balita 2,Rafa Fauzan Athalla,L,25-01-2024,3326072601240001,,,,,data anak balita 2.jpeg
193,Balita 2,Chairil Rafai Al Fatah,L,25-08-2023,3326072508230004,,,,,data anak balita 2.jpeg
194,RT 03,Fabian Arsenio Hengkara,L,03-01-2024,3326070301240001,,,,,data anak balita 3.jpeg
195,RT 03,Faradisa Zea Assyifa,P,25-08-2023,3326076508230002,,,,,data anak balita 3.jpeg
196,RT 03,Alaha Maida Afra,P,15-05-2025,3326075505250002,,,,,data anak balita 3.jpeg
197,RT 03,Senja Vio Prosista,P,30-07-2022,3326077007220001,,,,,data anak balita 3.jpeg
198,RT 03,Aisha Natiya Almahyra,P,22-06-2023,332607620623,,,,,data anak balita 3.jpeg
199,Prasekolah,Aisyah Fatma Wijaya,P,14-04-2020,3326075404200001,,,,,data balita prasekolah.jpeg
200,RT 04,Raniya Isyana Oktavia,P,27-10-2022,3326076710220003,,,,,data anak balita 4.jpeg
201,RT 04,Ahmad Hafidh,L,18-05-2022,3326071805220002,,,,,data anak balita 4.jpeg
`;

const TK_CSV = `
1,Kelas B,ADISYA NATALIA PUTRI,2019-06-03,3326074306190002,data tk.jpeg
2,Kelas B,ANGGITA CALLISTA AYARA,2019-08-25,3326076508190002,data tk.jpeg
3,Kelas B,ANNASYA FARRA SHAKAILA,2019-06-18,3326075806190002,data tk.jpeg
4,Kelas B,BREELEA ZHIVA RHAMADANI M,2019-05-27,3326076705190001,data tk.jpeg
5,Kelas B,DHEFIN EL FATIH,2019-06-20,3326072006190001,data tk.jpeg
6,Kelas B,GIBRAN ARFAN EVANO,2019-12-08,3326070812190001,data tk.jpeg
7,Kelas B,M. ALVARO RAFANDRA,2020-04-14,3326071404200003,data tk.jpeg
8,Kelas B,MAHREEN SHAFANA ALMAHYRA,2019-12-22,3326076212190001,data tk.jpeg
9,Kelas B,MUHAMMAD ADRIAN PRADIPTA AMZARI,2019-10-18,3326071810190001,data tk.jpeg
10,Kelas B,MUHAMMAD KAFIE EL AZZAM,2019-06-11,3326071106190002,data tk.jpeg
11,Kelas B,NAISILA PRISELI,2019-05-05,3326074505190002,data tk.jpeg
12,Kelas B,NAYLIS FAHIMA ANUM,2020-03-31,3326077103200002,data tk.jpeg
13,Kelas B,NIZAM SAID RAMADHAN,2019-05-19,3326071905190001,data tk.jpeg
14,Kelas B,QIANA AMEERA MICEL,2020-01-04,3326074401200002,data tk.jpeg
15,Kelas B,RAFASHA DANU ARSHAQ,2019-02-13,3171041302190004,data tk.jpeg
16,Kelas B,SYAFIQ ALVIAN GHIFARI,2019-09-27,3326072709190002,data tk.jpeg
17,TK Nusa Indah,AIRA MIFTAHURIZKI,2021-04-05,3326074504210001,data anak tk 2.jpeg
18,TK Nusa Indah,AKHMAR NIZAMA,2020-09-05,3329060509200001,data anak tk 2.jpeg
19,TK Nusa Indah,ALVINO IZZAN PRADIPTA,2020-06-11,3326071106200004,data anak tk 2.jpeg
20,TK Nusa Indah,AZAM AULIAN PUTRA,2020-12-25,3326072512200001,data anak tk 2.jpeg
21,TK Nusa Indah,HAURA QIANA AISYA,2020-09-09,3326074909200001,data anak tk 2.jpeg
22,TK Nusa Indah,KAYLA PUTRI RAMADHANI,2021-05-03,3326074305210003,data anak tk 2.jpeg
23,TK Nusa Indah,LIVIA MAUREEN JUANDI,2021-05-05,3326074505210004,data anak tk 2.jpeg
24,TK Nusa Indah,MUHAMMAD ADZRA RAFFA ZAHFRAN,2021-02-09,3326070902210001,data anak tk 2.jpeg
25,TK Nusa Indah,NADHILAH SYAFAZEA ARTANTI,2021-02-23,3326076309210002,data anak tk 2.jpeg
26,TK Nusa Indah,RASYA ATHARRAZKA ELFATIH,2021-03-30,3326073003210002,data anak tk 2.jpeg
27,TK Nusa Indah,RYAN RAMADHANU,2020-05-20,3326072005200004,data anak tk 2.jpeg
28,TK Nusa Indah,RAYYA AGUSTINA PUTRI,2020-08-17,3326075708200001,data anak tk 2.jpeg
29,TK Nusa Indah,AHMAD ABHIZAR MUTTAQIN,2021-07-03,3327070307210002,data anak tk 2.jpeg
30,TK Nusa Indah,ALINDA PRATIWI,2021-07-25,3326076507210001,data anak tk 2.jpeg
31,TK Nusa Indah,ARUMI MAHERA,2022-04-15,3326075504220001,data anak tk 2.jpeg
32,TK Nusa Indah,ATHA HAFIZH FATHAILLAH,2022-03-15,3326071503220001,data anak tk 2.jpeg
33,TK Nusa Indah,HANAFI FAREL AL ATHAAR,2021-07-06,3326070607210001,data anak tk 2.jpeg
34,TK Nusa Indah,ICHA NUR SAFITRI,2021-08-09,3326074908210001,data anak tk 2.jpeg
35,TK Nusa Indah,KIRANA ALMAHYRA,2022-06-23,3326076306220002,data anak tk 2.jpeg
36,TK Nusa Indah,MUHAMMAD AL FATIH RAMADHAN,2022-04-18,3326071804220002,data anak tk 2.jpeg
37,TK Nusa Indah,MUHAMAD DANIEL ALVARO,2021-11-29,3326072911210003,data anak tk 2.jpeg
38,TK Nusa Indah,MUHAMMAD SURYA WIJAYA,2021-12-22,3326072212210001,data anak tk 2.jpeg
39,TK Nusa Indah,NADHIF ABQARI PRANAJA,2021-11-09,3326070911210001,data anak tk 2.jpeg
40,TK Nusa Indah,NAIRA SALWA AZZAHRA,2022-02-23,3326076302220002,data anak tk 2.jpeg
41,TK Nusa Indah,NAUFAL SYAHREZA,2022-05-27,3326072705220001,data anak tk 2.jpeg
42,TK Nusa Indah,ZELIN ZAKEISA,2021-02-13,3326075302210001,data anak tk 2.jpeg
43,TK Nusa Indah,HAFIZAH HUMAIRA,2022-08-02,3326074208220001,data anak tk 2.jpeg
`;

// Sheet 3 rows 58-86 (29 anak usia sekolah RT 02, lahir 2006-2016) -> masuk tabel remaja (Data Sekolah)
const ANAK_SEKOLAH_RT02_CSV = `
58,RT 02,M. Raditya Putra,L,26-08-2013,3326072608130001,,data anak 3.jpeg
59,RT 02,Slamet Reza Qulhak,L,25-01-2008,3326072501080003,,data anak 3.jpeg
60,RT 02,Iqbal Maulana,L,28-07-2011,3326052807110002,,data anak 3.jpeg
61,RT 02,Quinate Dinar Wulandari,P,03-11-2015,3326074311150003,,data anak 3.jpeg
62,RT 02,Kayla Azahra,P,31-03-2010,3326077103100003,,data anak 3.jpeg
63,RT 02,M. Nur Aripin,L,17-07-2013,3326071707130001,,data anak 3.jpeg
64,RT 02,Ananda Putra,L,03-07-2007,3326070307070002,,data anak 3.jpeg
65,RT 02,Sinta Amanda Putri,P,22-08-2014,3326076208140001,,data anak 3.jpeg
66,RT 02,Sella Ade Vaneza,P,17-07-2006,3326075707060001,,data anak 3.jpeg
67,RT 02,M. Waqiyul Ahdil Aripin,L,22-11-2010,3326072211100002,,data anak 3.jpeg
68,RT 02,Riskon Fatkha Alrusi,L,27-03-2011,3326072703110004,,data anak 3.jpeg
69,RT 02,M. Zidan Sabililah,L,26-05-2010,3326072605100001,,data anak 3.jpeg
70,RT 02,Nabila Aska Ulya,P,03-07-2009,3326074307090001,,data anak 3.jpeg
71,RT 02,Inez Kholifatul Zanah,P,10-11-2015,3326075011150001,,data anak 3.jpeg
72,RT 02,Miftahul Aziz Saputra,L,02-02-2012,3326070202120001,,data anak 3.jpeg
73,RT 02,M. Toha Habibi,L,20-01-2015,3326072001150001,,data anak 3.jpeg
74,RT 02,M. Khani Gizama,L,25-08-2011,3326072508110001,,data anak 3.jpeg
75,RT 02,Bahrul Ulum,L,21-09-2012,,,data anak 3.jpeg
76,RT 02,Fathul Bedhar Zargi,L,30-09-2012,3326073009120001,,data anak 3.jpeg
77,RT 02,Kamilahatur Rohmah,P,20-05-2013,3326076005130003,,data anak 3.jpeg
78,RT 02,Alya Mukhbita,P,12-12-2010,3326075212100001,,data anak 3.jpeg
79,RT 02,Faradita Oshyama Adzhar,P,19-03-2014,3326075903140006,,data anak 3.jpeg
80,RT 02,M. Adnan Alabian,L,24-03-2011,3326072403110002,,data anak 3.jpeg
81,RT 02,M. Arsya Danial Haqi,L,05-02-2010,3326070502100001,,data anak 3.jpeg
82,RT 02,Fatkhiana Ilma Novia,P,02-04-2016,3326074204160003,,data anak 3.jpeg
83,RT 02,Putri Amalia Soliha,P,31-08-2006,3326077108060001,,data anak 3.jpeg
84,RT 02,Fatimatuzzahroh,P,01-11-2010,3326074111100002,,data anak 3.jpeg
85,RT 02,Sesi Sugiyati,P,22-05-2007,3326076205070001,,data anak 3.jpeg
86,RT 02,Lailatul Sofia,P,20-10-2006,3326076010060001,,data anak 3.jpeg
`;

const REMAJA_CSV = `
1,RT 01 (10-20 th),Gibran Ahmad Ramadhan,L,12-04-2016,3326071204160001,,,,data ibu hamil dan remaja.jpeg
2,RT 01 (10-20 th),K. Nora Kayla,P,02-11-2016,3326074211160001,,,,data ibu hamil dan remaja.jpeg
3,RT 01 (10-20 th),Miftahul Huda,L,19-04-2016,3326071904160001,,,,data ibu hamil dan remaja.jpeg
4,RT 01 (10-20 th),Zhiva Ayunindya,P,01-03-2010,3326074103100002,,,,data ibu hamil dan remaja.jpeg
5,RT 01 (10-20 th),Apika Naswa Nurhabibah,P,18-05-2015,3326075805150001,,,,data ibu hamil dan remaja.jpeg
6,RT 01 (10-20 th),M. Karin Syahid Syahputra,L,14-03-2011,3326071403110001,,,,data ibu hamil dan remaja.jpeg
7,RT 01 (10-20 th),Arini Salina,P,18-12-2008,3326135812080002,,,,data ibu hamil dan remaja.jpeg
8,RT 01 (10-20 th),Abdul Rohim,L,22-01-2010,3326092201100001,,,,data ibu hamil dan remaja.jpeg
9,RT 01 (10-20 th),Nikmatul Kamelia,P,25-02-2006,3326076502060005,,,,data ibu hamil dan remaja.jpeg
10,RT 01 (10-20 th),Eva Adistin,P,19-08-2006,3326075908060001,,,,data ibu hamil dan remaja.jpeg
11,RT 01 (10-20 th),Saberani,P,28-07-2010,3326076807100003,,,,data ibu hamil dan remaja.jpeg
12,RT 01 (10-20 th),Risti Ardiano,L,29-01-2008,3326072901080002,,,,data ibu hamil dan remaja.jpeg
13,RT 01 (10-20 th),Najikhatul Ikromah,P,17-10-2007,3326115710070001,,,,data ibu hamil dan remaja.jpeg
14,RT 01 (10-20 th),Remaja RT 01 (No. 17),P,15-12-2011,3326075512110001,,,,data ibu hamil dan remaja.jpeg
15,Remaja (15-27),Annarta Andrean,,,,128,21.6,,data remaja.jpeg
16,Remaja (15-27),Arsyah Stania A.,,,,121,22.6,20,data remaja.jpeg
17,Remaja (15-27),Arif Hidayat,,,,129,21.7,18,data remaja.jpeg
18,Remaja (15-27),Aditya Saputra,,,,134,28.7,20,data remaja.jpeg
19,Remaja (15-27),Alif Saputra,,,,120,20.9,19,data remaja.jpeg
20,Remaja (15-27),Rafif Nur Alim,,,,120,20.6,18,data remaja.jpeg
21,Remaja (15-27),M. Aufa Rohan,,,,125,23,21,data remaja.jpeg
22,Remaja (15-27),M. Khoirur Rizal,,,,148,43,26.5,data remaja.jpeg
23,Remaja (15-27),Irgi Alvaro Rainor,,,,137,38.5,27,data remaja.jpeg
24,Remaja (15-27),Zatin Ilham,,,,142,30.6,21,data remaja.jpeg
25,Remaja (15-27),Ahmad Fauzan,,,,152,37.8,20,data remaja.jpeg
26,Remaja (15-27),Rahma Aistiana,,,,156,50,,data remaja.jpeg
27,Remaja (15-27),Laila Ane Ritanti,,,,152,39.6,,data remaja.jpeg
`;

const DEWASA_CSV = `
1,Fifit Puasanawah,P,31-12-1998,3326167112980001,data dewasa.jpeg
2,Amalia Novita Sari,P,01-09-1998,3326074109980002,data dewasa.jpeg
3,Kastirah,P,01-07-1969,3326074107690091,data dewasa.jpeg
4,Mulayimah,P,12-08-1981,3326075208810001,data dewasa.jpeg
5,Dian Febriyani,P,23-02-1995,3326076302950001,data dewasa.jpeg
6,Casrempi,P,07-07-1981,3326074707810001,data dewasa.jpeg
7,Elis,P,15-06-1993,3326075506930009,data dewasa.jpeg
8,Fitriyani,P,09-01-2000,3326074901000002,data dewasa.jpeg
9,Hanifah,P,18-11-1996,3326075811960021,data dewasa.jpeg
10,Endang Utami,P,25-01-1969,3326076501690001,data dewasa.jpeg
11,Barokah,P,07-04-1971,3326074704710002,data dewasa.jpeg
12,Sri Umum,P,02-05-1971,3326074205710002,data dewasa.jpeg
13,Kartika Ratnasari,P,09-01-1993,3326074901930001,data dewasa.jpeg
14,Khusnul Khotimah,P,02-05-1985,3326074205850001,data dewasa.jpeg
15,Sugiarti,P,12-05-1969,3326075205690003,data dewasa.jpeg
16,Karomah,P,18-12-1994,3326075812940001,data dewasa.jpeg
17,Eli Puji Lestari,P,10-04-1979,3326075004790001,data dewasa.jpeg
18,Jaenah,P,,,data dewasa 3.jpeg
19,Muryati,P,25-05-1967,3326076505670001,data dewasa 3.jpeg
20,Kartini,P,19-08-1966,3326075908660001,data dewasa 3.jpeg
21,Sri Kuat,P,25-06-1962,3326076506620001,data dewasa 3.jpeg
22,Saimah,P,17-05-1966,3326075705660002,data dewasa 3.jpeg
23,Suenah,P,16-12-1952,3326075612520001,data dewasa 3.jpeg
24,Damuri,P,25-07-1953,3326076507530001,data dewasa 3.jpeg
25,Damusri,P,11-09-1960,3326075109600041,data dewasa 3.jpeg
26,Wahuri,P,30-06-1956,3326077006560003,data dewasa 3.jpeg
27,Suntung,L,12-06-1943,3326071206430003,data dewasa 3.jpeg
28,Kaltum,P,11-12-1959,3326075112590021,data dewasa 3.jpeg
29,Jumandiroh,P,21-03-1962,3326076103620002,data dewasa 3.jpeg
30,Kartiyem,P,01-04-1963,3326074104630002,data dewasa 3.jpeg
31,Suri Slamet,P,07-06-1965,3326074706650041,data dewasa 3.jpeg
32,Sariyah,P,01-07-1934,3326074107340076,data dewasa 3.jpeg
33,Suhardi,L,17-09-1968,3326071709680001,data dewasa 3.jpeg
34,Sumyah,P,11-12-1969,3326075112690001,data dewasa 3.jpeg
35,Daram,,25-10-1956,3326072510560001,data dewasa 3.jpeg
36,Danusri,P,,3326075511600001,data dewasa 3.jpeg
37,Holomi,,,3326076006650002,data dewasa 3.jpeg
38,Siti Rahati,P,,3326076807550001,data dewasa 3.jpeg
39,Daumi,P,,3326075704900001,data dewasa 3.jpeg
40,Karri,,30-06-1954,3326077006540121,data dewasa 4.jpeg
41,Suharsih,P,19-01-1963,3326075901630001,data dewasa 4.jpeg
42,Sukarelawati,P,07-06-1965,3326074706650041,data dewasa 4.jpeg
43,Supakti,P,01-07-1955,3326074107550061,data dewasa 4.jpeg
44,Castirah,P,19-02-1963,3326075902630001,data dewasa 4.jpeg
45,Karniti,P,08-12-1968,3326074812680002,data dewasa 4.jpeg
46,Muniri,P,22-08-1960,3326076208600001,data dewasa 4.jpeg
47,Sulastri,P,02-01-1962,3326074201620001,data dewasa 4.jpeg
48,Tinah,P,15-09-1957,3326075509570001,data dewasa 4.jpeg
49,Siti Mauryat,P,01-07-1965,3326074107650001,data dewasa 4.jpeg
50,Sugiarti,P,01-07-1955,,data dewasa 4.jpeg
51,Erni,P,27-09-1960,3326076709600022,data dewasa 4.jpeg
52,Carma,P,25-07-1946,3326076507460009,data dewasa 4.jpeg
53,Carmiah,P,01-02-1966,3326074102660242,data dewasa 4.jpeg
54,Mariyah,P,02-01-1965,3326095401650001,data dewasa 4.jpeg
55,Tinah (2),P,02-03-1962,3326075003620001,data dewasa 4.jpeg
56,Saoron,P,01-06-1958,3326074106580002,data dewasa 4.jpeg
57,Murijah,P,04-03-1959,3326074403590001,data dewasa 4.jpeg
58,Tasmiah,P,08-04-1958,3326075804580001,data dewasa 4.jpeg
59,Turah,P,,3326075208480001,data dewasa 4.jpeg
60,Kasih,P,,3326075406600001,data dewasa 4.jpeg
61,Farid,L,,3326072903410003,data dewasa 4.jpeg
62,Tikomet,P,,3326074112480001,data dewasa 4.jpeg
63,Sipon,P,,3326075405520001,data dewasa 4.jpeg
64,Sutinah,P,,3326076504500001,data dewasa 4.jpeg
65,Rumini,P,,3326075602600001,data dewasa 4.jpeg
66,Rumanah,P,,3326075405650022,data dewasa 4.jpeg
67,Suliyah,P,,3326076107650001,data dewasa 4.jpeg
68,Casmur,P,,3326077005690061,data dewasa 4.jpeg
69,Casmai,P,,3326074107610241,data dewasa 4.jpeg
70,Turipah,P,16-09-1983,3326075609830003,data dewasa 6.jpeg
71,Septi Kholipah,P,23-09-2002,3326076309020021,data dewasa 6.jpeg
72,Endang Lis,P,29-08-1984,3326076908840001,data dewasa 6.jpeg
73,Eka Aprilina,P,19-04-2005,3326075904050001,data dewasa 6.jpeg
74,Kasmurah,P,15-07-1989,3326075507890041,data dewasa 6.jpeg
75,Aisah,P,15-07-2001,3326075507010002,data dewasa 6.jpeg
76,Noksin,P,19-02-1981,3326075902810002,data dewasa 6.jpeg
77,Anita,P,08-12-1994,3326074812940001,data dewasa 6.jpeg
78,Dia Indriyani,P,15-05-2000,3326075505000001,data dewasa 6.jpeg
79,Nur Kholifah,P,20-04-1996,3326076004960002,data dewasa 6.jpeg
80,Siti Fadilah,P,31-10-1994,3326077110940001,data dewasa 6.jpeg
81,Mursiti,P,01-08-1976,3326076508000001,data dewasa 6.jpeg
82,Siti Aminah,P,27-11-1983,3326076711830001,data dewasa 6.jpeg
83,Dina Sarafah,P,27-03-2001,3326076703010006,data dewasa 6.jpeg
84,Efa Muliyanti,P,13-03-2002,3304125303020003,data dewasa 6.jpeg
85,Priyatin,P,08-06-1980,3326077006710021,data dewasa 6.jpeg
86,Irmawati,P,06-10-1996,3326074610960004,data dewasa 6.jpeg
87,Ita Setyaningsih,P,02-09-1998,3326074209980001,data dewasa 6.jpeg
88,Purwati,P,01-07-1976,3326074607760009,data dewasa 6.jpeg
89,Fatimatun Nisa,P,18-07-2002,3326075807020001,data dewasa 6.jpeg
90,Mumpriyah,P,03-07-1968,3326074307680001,data dewasa 6.jpeg
91,Tarminah,P,18-10-1986,3326075810840001,data dewasa 6.jpeg
92,Kasturah,P,,3326075004690021,data dewasa 7.jpeg
93,Kaltum,P,11-12-1959,3326075112590021,data dewasa 7.jpeg
94,Khofifah,P,,3325069019100005,data dewasa 7.jpeg
95,Jahati,P,19-09-1965,3326077006700165,data dewasa 7.jpeg
96,Darsinah,P,20-01-1970,3326076001700001,data dewasa 7.jpeg
97,Siti Khuzaimah,P,22-11-1986,3326066211860003,data dewasa 7.jpeg
98,Erni Diastuti,P,11-06-1998,3326075106980001,data dewasa 7.jpeg
99,Suprihatin,P,,3326076805770001,data dewasa 7.jpeg
100,Dina Aprilia,P,06-04-2007,3326074604070004,data dewasa 7.jpeg
101,Tri Susanti,P,23-06-1995,3326076306950002,data dewasa 7.jpeg
102,Kartiyah,P,22-01-1969,3326076201690001,data dewasa 7.jpeg
103,Muryati,P,18-11-1969,3326075811690001,data dewasa 7.jpeg
104,Rohmat,L,25-07-1967,3326072507670001,data dewasa 7.jpeg
105,Warniti,P,,3326074904980009,data dewasa 7.jpeg
106,Reni Aprilia,P,16-01-2002,3326075601020001,data dewasa 7.jpeg
107,Tika,P,10-01-1991,3326075001910004,data dewasa 7.jpeg
108,Tariyah,P,,,data dewasa 7.jpeg
109,Yayuk Hotimah,P,12-03-1997,3326075203970002,data dewasa 7.jpeg
110,Misrohah,P,,,data dewasa 7.jpeg
111,Tri Mulyo,L,,,data dewasa 7.jpeg
112,Suri Slamet,P,03-06-1965,3326074306650041,data dewasa 7.jpeg
113,Ariana,,,,data dewasa 2.jpeg
114,Ria Septiani,P,24-09-1992,3326076409920002,data dewasa 2.jpeg
115,Kholinikmah,P,23-12-1991,3326076312910001,data dewasa 2.jpeg
116,Barkah,P,12-01-1975,3326075201750001,data dewasa 2.jpeg
117,Suwandi,L,18-05-1987,3326071805870002,data dewasa 2.jpeg
118,Munarko,L,01-04-1986,3326070104880003,data dewasa 2.jpeg
119,Titik Rahayu,P,01-07-1984,3326074107840001,data dewasa 2.jpeg
120,Riski Elawati,P,16-04-2001,3326075604010003,data dewasa 8.jpeg
121,Daurip,P,13-10-1968,3326075310680001,data dewasa 8.jpeg
122,Wiwik Maryani,P,18-01-2003,3326075801030001,data dewasa 8.jpeg
123,Harti,P,23-06-1986,3326076306860003,data dewasa 8.jpeg
124,Wulan Sari,P,16-10-2000,3326074307000041,data dewasa 8.jpeg
125,Yulianti,P,02-07-1995,3326074207950001,data dewasa 8.jpeg
126,Musnaeni,P,11-05-1979,3326075105790001,data dewasa 8.jpeg
127,Yatinah,P,04-09-1979,3326074409790001,"data dewasa 9.jpeg (Dk. Sonto: Umur 47, BB 92, TB 155, LILA 35, LP 121, Tensi 179/102)"
128,Risnawati,P,20-04-1974,3326076004740002,"data dewasa 9.jpeg (Dk. Sonto: Umur 52, BB 57, TB 155, LILA 27, LP 78, Tensi 103/70)"
129,Tatik Solehatun,P,15-10-1997,3326075510970001,"data dewasa 9.jpeg (Dk. Sonto: Umur 29, BB 65, TB 155, LILA 30, LP 92, Tensi 116/72)"
`;

// Lansia 1-67: menggunakan hasil verifikasi nama dari data lansia.jpeg + nilai pengukuran lengkap
const LANSIA_DATA = [
  { nama: "Tarminah", usia: null, bb: 41.6, tb: 149, lp: 68, tensi: "155/97" },
  { nama: "Kasri", usia: 71, bb: 49, tb: 149, lp: 85, tensi: "153/91" },
  { nama: "Susanti", usia: 59, bb: 57, tb: 157, lp: 90, tensi: "137/69" },
  { nama: "Danonah", usia: null, bb: 36, tb: 142, lp: 72, tensi: "159/75" },
  { nama: "Hastuti", usia: 63, bb: 59, tb: 141, lp: 95, tensi: "170/85" },
  { nama: "Sukarelawati", usia: 61, bb: 58, tb: 148, lp: 87, tensi: "125/93" },
  { nama: "Supakti", usia: 71, bb: 50, tb: 149, lp: 78, tensi: "132/80" },
  { nama: "Castirah", usia: 57, bb: 57, tb: 145, lp: 86, tensi: "145/101" },
  { nama: "Kami", usia: 51, bb: 81, tb: 155, lp: 105, tensi: "118/82" },
  { nama: "Muniri", usia: 58, bb: 36, tb: 152, lp: 65, tensi: "115/66" },
  { nama: "Sulastri", usia: 75, bb: 37, tb: 145, lp: 70, tensi: "150/95" },
  { nama: "Tinah", usia: 68, bb: 54, tb: 140, lp: 67, tensi: "127/60" },
  { nama: "Siti Mauryat", usia: 63, bb: 78, tb: 140, lp: 91, tensi: "170/99" },
  { nama: "Sugiarti", usia: 64, bb: 47.7, tb: 176, lp: 80, tensi: "163/89" },
  { nama: "Donah", usia: 67, bb: 42.3, tb: 145, lp: 81, tensi: "146/82" },
  { nama: "Erni", usia: 65, bb: 73.7, tb: 148, lp: 101, tensi: "130/86" },
  { nama: "Carma", usia: 80, bb: 35, tb: 144, lp: 68, tensi: "112/82" },
  { nama: "Carmiah", usia: 60, bb: 48.1, tb: 148, lp: 74, tensi: "127/73" },
  { nama: "Mariyah", usia: 70, bb: 49.5, tb: 146, lp: 78, tensi: "125/83" },
  { nama: "Waryati", usia: 73, bb: 34, tb: 135, lp: 61, tensi: "139/72" },
  { nama: "Kastirah", usia: 57, bb: 53, tb: 142, lp: 86, tensi: "148/109" },
  { nama: "Tinahri", usia: 67, bb: 51, tb: 139, lp: 83, tensi: "140/98" },
  { nama: "Saoron", usia: 66, bb: 42, tb: 136, lp: 78, tensi: "132/97" },
  { nama: "Murijah", usia: 68, bb: 75, tb: 150, lp: 101, tensi: "173/113" },
  { nama: "Carmiah (2)", usia: 70, bb: 43, tb: null, lp: 82, tensi: "134/63" },
  { nama: "Sri Umum", usia: 55, bb: 50, tb: null, lp: 85, tensi: "121/77" },
  { nama: "Turah", usia: 78, bb: 41.5, tb: 145, lp: 76, tensi: "165/90" },
  { nama: "Kasih", usia: 61, bb: 33.5, tb: 140, lp: 63, tensi: "100/65" },
  { nama: "Partia", usia: 65, bb: 55, tb: 159, lp: 70, tensi: "125/68" },
  { nama: "Tikomet", usia: 78, bb: 40.6, tb: 153, lp: 68, tensi: "151/128" },
  { nama: "Sipon", usia: 77, bb: 42.5, tb: 138, lp: 75, tensi: "130/81" },
  { nama: "Riyah", usia: 61, bb: 52.4, tb: 164, lp: 83, tensi: "182/94" },
  { nama: "Sutinah", usia: 81, bb: 47.6, tb: 149, lp: 86, tensi: "169/82" },
  { nama: "Rumini", usia: 66, bb: 37.8, tb: 132, lp: 97, tensi: "160/98" },
  { nama: "Rumanah", usia: 61, bb: 43.9, tb: 146, lp: 82, tensi: "132/79" },
  { nama: "Suliyah", usia: 61, bb: 37, tb: 138, lp: 72, tensi: "150/88" },
  { nama: "Casmur", usia: 58, bb: 53, tb: 145, lp: 82, tensi: "166/89" },
  { nama: "Casmini", usia: 66, bb: 52, tb: 145, lp: 80, tensi: "161/88" },
  { nama: "Casmai", usia: 66, bb: 55, tb: null, lp: null, tensi: "178/90" },
  { nama: "Casma", usia: 69, bb: 76, tb: null, lp: null, tensi: "127/63" },
  { nama: "Saton", usia: 62, bb: null, tb: null, lp: null, tensi: "139/80" },
  { nama: "Pondiyah", usia: 62, bb: null, tb: null, lp: null, tensi: "121/72" },
  { nama: "Ra'etan", usia: 78, bb: null, tb: null, lp: null, tensi: "119/68" },
  { nama: "Casmur (2)", usia: 78, bb: 57.5, tb: 148, lp: null, tensi: null },
  { nama: "Muryati", nik: "3326075811690001", usia: 60, bb: 44.5, tb: 135, lp: null, tensi: null },
  { nama: "Kartini", usia: 61, bb: 66, tb: 148, lp: 86, tensi: "177/89" },
  { nama: "Sri Kuat", usia: 60, bb: 57, tb: 140, lp: 89, tensi: null },
  { nama: "Saimah", usia: 77, bb: 61, tb: 145, lp: 104, tensi: null },
  { nama: "Suenah", usia: 79, bb: 29, tb: 138, lp: 73, tensi: null },
  { nama: "Damuri", usia: 79, bb: 92.3, tb: 141, lp: 86, tensi: null },
  { nama: "Damusri", usia: 66, bb: 53.8, tb: 146, lp: 87, tensi: "125/74" },
  { nama: "Wahuri", usia: 70, bb: 53, tb: 160, lp: 82, tensi: "134/88" },
  { nama: "Suntung", usia: 83, bb: null, tb: null, lp: null, tensi: null },
  { nama: "Kaltum", nik: "3326075112590021", usia: 68, bb: 71, tb: 164, lp: 98, tensi: "155/88" },
  { nama: "Jumandiroh", usia: 70, bb: null, tb: 159, lp: 97, tensi: "153/81" },
  { nama: "Kartiyem", usia: 64, bb: 49.3, tb: 146, lp: 85, tensi: "197/96" },
  { nama: "Suri Slamet", nik: "3326074306650041", usia: 63, bb: 62.1, tb: 142, lp: 88, tensi: "148/88" },
  { nama: "Sariyah", usia: 61, bb: 34.7, tb: 151, lp: 66, tensi: "122/78" },
  { nama: "Kasmari", usia: 92, bb: 27.7, tb: 142, lp: 63, tensi: "136/78" },
  { nama: "Rianah", usia: 70, bb: 56.2, tb: null, lp: 67, tensi: "145/88" },
  { nama: "Wastri", usia: 76, bb: null, tb: null, lp: null, tensi: null },
  { nama: "Danusri", usia: 49, bb: 49.3, tb: null, lp: 90, tensi: "111/89" },
  { nama: "Holomi", usia: 46, bb: 48, tb: 150, lp: 76, tensi: "110/60" },
  { nama: "Siti Rahati", usia: 46, bb: 45.8, tb: null, lp: 83, tensi: "148/83" },
  { nama: "Daumi", usia: 38, bb: 38, tb: 141, lp: 68, tensi: "122/60" },
  { nama: "Musarah", usia: 51, bb: 51.4, tb: 138, lp: 94, tensi: "131/86" },
  { nama: "Sikun", usia: 47, bb: 46.7, tb: 133, lp: 84, tensi: "107/71" },
];

const IBU_HAMIL_CSV = `
1,Tiyan Handayani,03-12-1993,3326074312930001,data ibu hamil.jpeg; data ibu hamil 2.jpeg
2,Ayu Kumalasari,09-02-1998,3326075902980001,data ibu hamil.jpeg; data ibu hamil 2.jpeg; data ibu hamil dan remaja.jpeg
3,Kustikasari,15-09-1996,3326075509960004,data ibu hamil.jpeg; data ibu hamil 2.jpeg
4,Kartini,19-02-1983,3326075902830001,data ibu hamil.jpeg; data ibu hamil 2.jpeg
5,Ikah Sumiyati,30-04-1995,3326077004950001,data ibu hamil.jpeg; data ibu hamil 2.jpeg
6,Mei Larasati,16-05-1997,3326075605970001,data ibu hamil.jpeg; data ibu hamil 2.jpeg
7,Nur Halimah,20-12-1997,3326076012970002,data ibu hamil.jpeg; data ibu hamil 2.jpeg
8,Elviyah,19-06-1997,3326075906970021,data ibu hamil.jpeg; data ibu hamil 2.jpeg
9,Putri Sekarsari,11-07-2006,3326075107060003,data ibu hamil.jpeg; data ibu hamil 2.jpeg
10,Puji Lestari,07-08-1999,3326074708990002,data ibu hamil.jpeg; data ibu hamil 2.jpeg
11,Fiska Leviari,05-02-1996,3326074502960001,data ibu hamil.jpeg
`;

const IBU_MENYUSUI_CSV = `
1,RT 02,Nur Fadilah,15-07-1998,3326075507980003,ibu menyusui.jpeg; data dewasa 5.jpeg
2,RT 02,Nur Koriyah,12-02-1999,3326075202990011,ibu menyusui.jpeg; data dewasa 5.jpeg
3,RT 02,Ernah,26-10-1992,3326076610920001,ibu menyusui.jpeg; data dewasa 5.jpeg
4,RT 02,Uswatun Khasanah,14-02-2000,3326075402000002,ibu menyusui.jpeg; data dewasa 5.jpeg
5,RT 02,Surita,17-08-1990,3326074511010001,ibu menyusui.jpeg; data dewasa 5.jpeg
6,RT 03,Listianingsih,29-06-1990,3326076906900001,ibu menyusui.jpeg; data dewasa 5.jpeg
7,RT 03,Widia Ervina,29-07-2000,3326076907000003,ibu menyusui.jpeg; data dewasa 5.jpeg
8,RT 03,Rosowati,30-04-1988,3326077004880001,ibu menyusui.jpeg; data dewasa 5.jpeg
9,RT 03,Dwi Mei Musiroh,14-05-1996,3326075405960002,ibu menyusui.jpeg; data dewasa 5.jpeg
10,RT 03,Risiyah,29-08-1990,3326076908900002,ibu menyusui.jpeg; data dewasa 5.jpeg
11,RT 04,Adek Puspita Anggraini,17-11-1992,3316065711920003,ibu menyusui.jpeg; data dewasa 5.jpeg
12,Posyandu,Vera Agustina,16-05-1994,3326075605940003,ibu menyusui 2.jpeg
13,Posyandu,Novita Sari,01-09-1998,3326074109980004,ibu menyusui 2.jpeg
14,Posyandu,Riska Lidiyawati,,3326075703970001,ibu menyusui 2.jpeg
15,Posyandu,Tanti Murismawati,,3326075312000001,ibu menyusui 2.jpeg
16,Posyandu,Lilik Tri Indahsari,30-05-1997,3326077005970001,ibu menyusui 2.jpeg
17,Posyandu,Nur Hikmah,,3326075111960001,ibu menyusui 2.jpeg
18,Posyandu,Qotimah,17-08-1998,3326075708980001,ibu menyusui 2.jpeg
19,Posyandu,Kurnipah,,3326074303830001,ibu menyusui 2.jpeg
20,Posyandu,Tika Agustina,03-08-1996,3326074308960001,ibu menyusui 2.jpeg
21,Posyandu,Ika Yuliana,13-03-1997,3326075303970001,ibu menyusui 2.jpeg
22,Posyandu,Anas Sundari,05-09-1990,,ibu menyusui 2.jpeg
23,Posyandu,Kunafiyah,09-09-1991,3326074909910005,ibu menyusui 2.jpeg
24,Posyandu,Savitra Yumara,26-06-1994,3326076606940101,ibu menyusui 2.jpeg
25,Posyandu,Rini Listyaningsih,,3326074312900001,ibu menyusui 2.jpeg
26,Penimbangan,Unarni,,3326075907980002,data penimbangan ibu menyusui.jpeg
27,Penimbangan,Dina Aprilia,,3326074604070004,data penimbangan ibu menyusui.jpeg
28,Penimbangan,Tika,,3326075601020001,data penimbangan ibu menyusui.jpeg
29,Penimbangan,Reni Apriliya,,3326074404980004,data penimbangan ibu menyusui.jpeg
30,Penimbangan,Komariyah,,3326174910990004,data penimbangan ibu menyusui.jpeg
31,Penimbangan,Tuti,,3326075106980001,data penimbangan ibu menyusui.jpeg
32,Penimbangan,Indayati,23-07-1993,3326045803930001,data penimbangan ibu menyusui.jpeg
33,Penimbangan,Imanunah,05-06-1995,3326074506950001,data penimbangan ibu menyusui.jpeg
34,Penimbangan,Ani Ayah Hikmah,,3326065002970001,data penimbangan ibu menyusui.jpeg
35,Penimbangan,Yuli Anika,,3326074407990001,data penimbangan ibu menyusui.jpeg
36,Penimbangan,Wahyutri,,3326076005000001,data penimbangan ibu menyusui.jpeg
37,Penimbangan,Murniati,,3326096512030002,data penimbangan ibu menyusui.jpeg
38,Penimbangan,Almalia,,3326074906000021,data penimbangan ibu menyusui.jpeg
39,Penimbangan,Nok Farida,,3216094811860004,data penimbangan ibu menyusui.jpeg
40,Penimbangan,Ratna Setiowati,,3326074502020001,data penimbangan ibu menyusui.jpeg
41,Penimbangan,Nevi Apriyani,,3326076604970001,data penimbangan ibu menyusui.jpeg
42,Penimbangan,Istikomah,,3326076210920041,data penimbangan ibu menyusui.jpeg
43,Penimbangan,Masitoh,,3326074912990021,data penimbangan ibu menyusui.jpeg
44,Penimbangan,Nur Anisa,,3326416912910001,data penimbangan ibu menyusui.jpeg
45,Penimbangan,Suprihatin,,,data penimbangan ibu menyusui.jpeg
`;

const ORANG_TUA_CSV = `
1,Lukiyah / Sobihi,Zea Fathina Kayra,10-03-2021,data anak.jpeg
2,Sri Ayati / Daryanto,Naira Salwa Azzahra,23-02-2022,data anak.jpeg
3,Rohmawati / Riharso,Hanafi Farel Al Athar,06-07-2021,data anak.jpeg
4,Ela Apriyani / M. Yusup,Elshanum Sheris Anya,01-10-2023,data anak.jpeg
5,Rohyati / Dedi Mulyadi,M. Salafi Pamungkas,05-09-2023,data anak.jpeg
6,Dian Mailarsih / Hartanto,M. Al Fatin Ramadhan,18-04-2022,data anak.jpeg
7,Ayu Alamsyah / Agung P.,Belvaria Elsabira Almahira,28-05-2023,data anak.jpeg
8,Ayu Alamsyah / Agung P.,Davindra Ryuga A.,07-09-2025,data anak.jpeg
9,Ela Apriyani / M. Yusup,M. Denzi,21-09-2025,data anak.jpeg
10,Hesvi Karina / Neneng A.W.,Arina Embun Wibowo,04-02-2023,data anak.jpeg
11,Dwi Irnawati / Dulmukti,M. Fatan Melviano,09-05-2022,data anak.jpeg
12,Wisnu Wati / Wisnu P.,Prameswari Zayana Wisnu,19-04-2023,data anak.jpeg
13,Mar'atus S.,Munaya Baheera,19-09-2024,data anak.jpeg
14,Hesti Nugraeni / Bambang S.,Kian Davindra Pranadipta,20-05-2023,data anak.jpeg
15,Kunafiyah / Raspani,Diandra Vania Daniswara,12-06-2023,data anak.jpeg
16,Wiwik H.,Bima Bagas,08-09-2025,data anak.jpeg
17,Kunafiyah / Raspani,Nagiya Jazlin Almafaza,12-02-2024,data anak.jpeg
18,M. Bintang S.,Satya Deska Aditya,11-02-2023,data anak.jpeg
19,Feni / Aditya,Shava Kalista Putri Adreena,04-11-2023,data anak.jpeg
20,Nur Noviarti / Agus S.,Adiva Arsila Safina,04-12-2021,data anak.jpeg
21,Tri Puji / Farmudi,Atha Hafizh Fatailah,15-03-2022,data anak.jpeg
22,Fera Agustina / Haryanto,Arumi Mahera,15-04-2022,data anak.jpeg
23,Tatra Sukmasari / Slamet,Givari Syafi Muzaki,21-09-2023,data anak.jpeg
24,Petro Gupito / Iban,M. Rayan Al Akhtar,03-08-2022,data anak.jpeg
25,Kurnasih / Masikun,Gita Dinara Nasya,19-11-2023,data anak.jpeg
26,Waryanti / Riki Pandora,Restu Indah Kumalasari,25-01-2023,data anak.jpeg
27,Siti Muninggar / Kusmono,Kirana Almahira,23-06-2022,data anak.jpeg
28,Aida / Setiyo Triyanto,Galih Bayu Aji,24-04-2024,data anak.jpeg
29,Agus Ervina / Kasto,Fara Nisha Amanda,03-02-2023,data anak.jpeg
30,Dian Sari / Sutrisno,M. Uwais Al Qorri,09-04-2024,data anak.jpeg
31,Risanti / Dian Andi,Arkana Kenan Sadafi,14-11-2024,data anak.jpeg
32,Mursida Ulfa / Edi Rismawan,M. Daniel Al Faro,29-11-2021,data anak.jpeg
33,Mursida Ulfa / Edi Rismawan,M. Reyndra Ardhana,18-06-2025,data anak.jpeg
34,Triana / Harsono,Nadif Abqori Pranaja,09-11-2021,data anak.jpeg
35,Harina S. / Juandi,Livia Maureen Juandi,15-05-2021,data anak.jpeg
36,Harina S. / Juandi,Arcelio Zafier,02-11-2024,data anak.jpeg
37,Riska / Agus,Nazila Mezura,09-11-2024,data anak.jpeg
38,Kholidah / Agus,Ara Sheza Lafatun Nisa,27-12-2024,data anak.jpeg
39,Kurnipah / Dito,M. Bilal Al Fatin,11-09-2023,data anak 2.jpeg
40,Junita / Raminto,Rasya Armito K.,28-11-2024,data anak 2.jpeg
41,Nur Hikmah / Abdul,Argantara Prasetio,23-02-2025,data anak 2.jpeg
42,Tika Agustina / Nurman,Kenzi Algaizan,21-04-2025,data anak 2.jpeg
43,Hafidion / Saronto,Nehan Aksa B.,21-04-2025,data anak 2.jpeg
44,Kurnipah,Aluna Freeya Nadifa,16-07-2025,data anak 2.jpeg
45,Novita Sari,M. Kaafi Sarkara Azza,02-07-2025,data anak 2.jpeg
46,Ayu Lestari / Dwi Harto,Javas Rigana Sabit,13-10-2023,data anak 2.jpeg
47,Ika Yuliana / Ayar,Gina Agata Ayara,12-11-2025,data anak 2.jpeg
48,Rosi Alprana / Abdul,A. Gibran Arsya A.,22-04-2025,data anak 2.jpeg
49,Anas Sundari / Pujo Utomo,Alisha Mikaila Aprilia,24-04-2026,data anak 2.jpeg
50,Suwarni / Nuragih,Ibnu Rijal Husaini,01-08-2026,data anak 2.jpeg
51,Kurnia / Fauzi,Rey Saka Arkatama,03-03-2026,data anak 2.jpeg
52,Supriyanto / Lilik Tri,Mahreen Viona Putri,08-08-2026,data anak 2.jpeg
53,Vera Agustina / Heriyanto,Andra Riki Wijaya,03-07-2026,data anak 2.jpeg
54,Khotimah / Hapit,Arsaka Pradipta Zauqi,,data anak 2.jpeg
55,Safitra Y. / Bayu P.,Kiara Alresya Zevanya,30-07-2026,data anak 2.jpeg
56,Tanti / Hasan,Elmeira Nafa Hasna,08-09-2026,data anak 2.jpeg
57,Darso,Zihanka Abizeve Giani,19-09-2026,data anak 2.jpeg
58,Suparto / Tafik,Kikanaya Arsyilla Fitriani,28-05-2024,data balita prasekolah.jpeg
59,Solehatun,Mahesa Revan Kenji Atharis,27-04-2024,data balita prasekolah.jpeg
60,Kuswanto / Masruroh,Gendis Arum,22-07-2024,data balita prasekolah.jpeg
61,Ari Taufik / Indaryati,Erina Resyakila,22-07-2024,data balita prasekolah.jpeg
62,Kunhadi / Risnawati,Balita Prasekolah #8,10-11-2019,data balita prasekolah.jpeg
63,Mawan,Aisyah Fatma Wijaya,14-04-2020,data balita prasekolah.jpeg
`;

function normName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "posbunda",
  });

  try {
    console.log("1. Menghapus constraint UNIQUE nik yang berpotensi menolak/menimpa baris...");
    for (const tbl of ["balita", "ibu"]) {
      const [idx] = await conn.query(
        `SHOW INDEX FROM \`${tbl}\` WHERE Column_name = 'nik' AND Non_unique = 0`,
      );
      for (const row of idx) {
        if (row.Key_name && row.Key_name !== "PRIMARY") {
          await conn.query(`ALTER TABLE \`${tbl}\` DROP INDEX \`${row.Key_name}\``);
          console.log(`   - Dropped UNIQUE index ${row.Key_name} on ${tbl}`);
        }
      }
    }

    console.log("2. Menghapus semua data lama dalam sistem (kecuali akun login & pengaturan)...");
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const tbl of [
      "pertumbuhan",
      "imunisasi",
      "balita",
      "tk_paud",
      "remaja",
      "dewasa",
      "lansia",
      "ibu",
      "users_mobile",
      "riwayat_pelayanan",
      "jadwal",
    ]) {
      await conn.query(`TRUNCATE TABLE \`${tbl}\``);
    }
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");

    // Ambil peta Pos -> petugas_id dari tabel petugas_posyandu (37 kader Pos 1 - Pos 8)
    const [petugasRows] = await conn.query(
      `SELECT id, pos_tugas FROM petugas_posyandu ORDER BY id ASC`,
    );
    const posToPetugasId = {};
    for (const p of petugasRows) {
      const key = String(p.pos_tugas || "").trim().toUpperCase();
      if (key && !posToPetugasId[key]) {
        posToPetugasId[key] = p.id;
      }
    }

    // 3. DATA ORANG TUA (users_mobile)
    console.log("3. Memasukkan Data Orang Tua (63 relasi -> users_mobile)...");
    const defaultPwd = hashPassword("123456");
    const ortuRows = parseCsvLines(ORANG_TUA_CSV);
    const ortuNameToId = {};
    const childToOrtu = {}; // normName(namaAnak) -> { id, nama }
    let ortuInserted = 0;

    for (const cols of ortuRows) {
      const [, namaOrtu, namaAnak, , sumber] = cols;
      if (!namaOrtu) continue;
      const key = namaOrtu.trim().toLowerCase();
      if (!ortuNameToId[key]) {
        const alamat = sumber.includes("prasekolah")
          ? "Dk. Sonto, Desa Pedawang"
          : "Desa Pedawang (POS 3)";
        const [res] = await conn.query(
          `INSERT INTO users_mobile (nama_lengkap, alamat, password, no_hp) VALUES (?, ?, ?, '-')`,
          [namaOrtu.trim(), alamat, defaultPwd],
        );
        ortuNameToId[key] = res.insertId;
        ortuInserted++;
      }
      if (namaAnak) {
        childToOrtu[normName(namaAnak)] = {
          id: ortuNameToId[key],
          nama: namaOrtu.trim(),
        };
      }
    }

    // 4. DATA BALITA (201 baris) + PERTUMBUHAN
    console.log("4. Memasukkan 201 Data Balita & Catatan Pertumbuhan...");
    const balitaRows = parseCsvLines(BALITA_CSV);
    let balitaCount = 0;
    let pertumbuhanCount = 0;
    const tanggalUkur = "2026-11-15";

    for (const cols of balitaRows) {
      const [, posRt, nama, jkRaw, tglRaw, nikRaw, bbRaw, tbRaw, lilaRaw, lkRaw] = cols;
      if (!nama) continue;

      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || null;
      const jkCode = (jkRaw || fromNik.jk || "").toUpperCase();
      const jenisKelamin = jkCode === "P" || jkCode === "F" ? "F" : jkCode === "L" ? "L" : null;
      const jenis_kelamin = jenisKelamin === "F" ? "P" : jenisKelamin === "L" ? "L" : null;
      const umur = calcUmurTeks(tglLahir);

      const posKey = String(posRt || "").trim().toUpperCase();
      const petugasId = posToPetugasId[posKey] || null;

      const linkedOrtu = childToOrtu[normName(nama)] || null;
      const alamat = posRt ? `Desa Pedawang (${posRt})` : "Desa Pedawang";
      const bb = toNum(bbRaw);
      const tb = toNum(tbRaw);
      const lila = toNum(lilaRaw);
      const lk = toNum(lkRaw);

      const [res] = await conn.query(
        `INSERT INTO balita (user_mobile_id, petugas_id, nama, nik, jenisKelamin, jenis_kelamin, tglLahir, umur, namaIbu, alamat, lila)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          linkedOrtu ? linkedOrtu.id : null,
          petugasId,
          nama,
          nik,
          jenisKelamin,
          jenis_kelamin,
          tglLahir,
          umur,
          linkedOrtu ? linkedOrtu.nama : null,
          alamat,
          lila,
        ],
      );
      balitaCount++;

      if (bb !== null || tb !== null || lk !== null || lila !== null) {
        await conn.query(
          `INSERT INTO pertumbuhan (balitaId, namaBalita, tanggal, berat, tinggi, lingkarKepala, lila)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [res.insertId, nama, tanggalUkur, bb ?? 0, tb ?? 0, lk, lila],
        );
        pertumbuhanCount++;
      }
    }

    // 5. DATA TK / PAUD (43 baris - TK Nusa Indah Pedawang)
    console.log("5. Memasukkan 43 Data TK / PAUD (TK Nusa Indah Pedawang)...");
    const tkRows = parseCsvLines(TK_CSV);
    let tkCount = 0;
    for (const cols of tkRows) {
      const [, kelompok, nama, tglRaw, nikRaw] = cols;
      if (!nama) continue;
      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || fromNik.tgl;
      const umur = calcUmurTeks(tglLahir);
      const namaSekolah =
        kelompok && kelompok !== "TK Nusa Indah"
          ? `TK Nusa Indah Pedawang (${kelompok})`
          : "TK Nusa Indah Pedawang";
      const linkedOrtu = childToOrtu[normName(nama)] || null;

      await conn.query(
        `INSERT INTO tk_paud (nama, nik, jenis_kelamin, tgl_lahir, umur, jenjang, nama_sekolah, nama_orang_tua, alamat)
         VALUES (?, ?, ?, ?, ?, 'TK', ?, ?, 'Desa Pedawang')`,
        [
          nama,
          nik,
          fromNik.jk,
          tglLahir,
          umur,
          namaSekolah,
          linkedOrtu ? linkedOrtu.nama : null,
        ],
      );
      tkCount++;
    }

    // 6. DATA REMAJA / ANAK SEKOLAH (27 Remaja + 29 Anak Sekolah RT 02 = 56 baris)
    console.log("6. Memasukkan 56 Data Remaja & Anak Sekolah (27 Remaja + 29 RT 02)...");
    let remajaCount = 0;
    for (const cols of parseCsvLines(REMAJA_CSV)) {
      const [, kelompok, nama, jkRaw, tglRaw, nikRaw, tbRaw, bbRaw, llaRaw, sumber] = cols;
      if (!nama) continue;
      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || null;
      const jk = jkRaw || fromNik.jk || null;
      const usia = calcAgeYears(tglLahir);
      const jenjang = inferJenjang(usia);
      await conn.query(
        `INSERT INTO remaja (nama, nik, jenis_kelamin, tgl_lahir, jenjang_sekolah, usia, tb, bb, lla, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          nama,
          nik,
          jk,
          tglLahir,
          jenjang,
          usia,
          toNum(tbRaw),
          toNum(bbRaw),
          toNum(llaRaw),
          `${kelompok} (${sumber})`,
        ],
      );
      remajaCount++;
    }

    for (const cols of parseCsvLines(ANAK_SEKOLAH_RT02_CSV)) {
      const [, wilayah, nama, jkRaw, tglRaw, nikRaw, , sumber] = cols;
      if (!nama) continue;
      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || null;
      const jk = jkRaw || fromNik.jk || null;
      const usia = calcAgeYears(tglLahir);
      const jenjang = inferJenjang(usia);
      await conn.query(
        `INSERT INTO remaja (nama, nik, jenis_kelamin, tgl_lahir, jenjang_sekolah, usia, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [nama, nik, jk, tglLahir, jenjang, usia, `${wilayah} (${sumber})`],
      );
      remajaCount++;
    }

    // 7. DATA DEWASA (129 baris)
    console.log("7. Memasukkan 129 Data Dewasa...");
    let dewasaCount = 0;
    for (const cols of parseCsvLines(DEWASA_CSV)) {
      const [, nama, jkRaw, tglRaw, nikRaw, sumber] = cols;
      if (!nama) continue;
      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || fromNik.tgl;
      const jk = jkRaw || fromNik.jk || null;
      let usia = calcAgeYears(tglLahir);
      let bb = null,
        tb = null,
        lila = null,
        lp = null,
        tensi = null;
      let alamat = "Desa Pedawang";

      if (sumber && sumber.includes("Dk. Sonto")) {
        alamat = "Dk. Sonto, Desa Pedawang";
        const mUmur = /Umur\s+(\d+)/i.exec(sumber);
        const mBB = /BB\s+([\d.]+)/i.exec(sumber);
        const mTB = /TB\s+([\d.]+)/i.exec(sumber);
        const mLila = /LILA\s+([\d.]+)/i.exec(sumber);
        const mLP = /LP\s+([\d.]+)/i.exec(sumber);
        const mTensi = /Tensi\s+([\d/]+)/i.exec(sumber);
        if (mUmur) usia = Number(mUmur[1]);
        if (mBB) bb = Number(mBB[1]);
        if (mTB) tb = Number(mTB[1]);
        if (mLila) lila = Number(mLila[1]);
        if (mLP) lp = Number(mLP[1]);
        if (mTensi) tensi = mTensi[1];
      }

      await conn.query(
        `INSERT INTO dewasa (nama, nik, tgl_lahir, usia, jenis_kelamin, bb, tb, lila, lp, tensi, alamat, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [nama, nik, tglLahir, usia, jk, bb, tb, lila, lp, tensi, alamat, sumber || null],
      );
      dewasaCount++;
    }

    // 8. DATA LANSIA (67 baris)
    console.log("8. Memasukkan 67 Data Lansia...");
    let lansiaCount = 0;
    for (const l of LANSIA_DATA) {
      await conn.query(
        `INSERT INTO lansia (nama, nik, usia, alamat, bb, tb, lp, tensi)
         VALUES (?, ?, ?, 'Desa Pedawang', ?, ?, ?, ?)`,
        [l.nama, l.nik || null, l.usia ?? null, l.bb ?? null, l.tb ?? null, l.lp ?? null, l.tensi || null],
      );
      lansiaCount++;
    }

    // 9. DATA IBU HAMIL (11 baris) & IBU MENYUSUI (45 baris)
    console.log("9. Memasukkan 11 Data Ibu Hamil & 45 Data Ibu Menyusui...");
    let hamilCount = 0;
    for (const cols of parseCsvLines(IBU_HAMIL_CSV)) {
      const [, nama, tglRaw, nikRaw] = cols;
      if (!nama) continue;
      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || fromNik.tgl;
      const usia = calcAgeYears(tglLahir);
      await conn.query(
        `INSERT INTO ibu (nama, nik, usia, status, hpht, noHp, petugas_id)
         VALUES (?, ?, ?, 'Hamil', NULL, NULL, NULL)`,
        [nama, nik, usia],
      );
      hamilCount++;
    }

    let menyusuiCount = 0;
    for (const cols of parseCsvLines(IBU_MENYUSUI_CSV)) {
      const [, , nama, tglRaw, nikRaw] = cols;
      if (!nama) continue;
      const nik = nikRaw || null;
      const fromNik = extractFromNik(nik);
      const tglLahir = parseDMYorYMD(tglRaw) || fromNik.tgl;
      const usia = calcAgeYears(tglLahir);
      await conn.query(
        `INSERT INTO ibu (nama, nik, usia, status, hpht, noHp, petugas_id)
         VALUES (?, ?, ?, 'Menyusui', NULL, NULL, NULL)`,
        [nama, nik, usia],
      );
      menyusuiCount++;
    }

    console.log("\n✅ SELESAI! Seluruh data lama dihapus dan 9 sheet data baru berhasil dimasukkan:");
    console.log(`- Data Balita (` + "balita" + `)          : ${balitaCount}`);
    console.log(`- Pertumbuhan Balita          : ${pertumbuhanCount}`);
    console.log(`- Data TK / PAUD (tk_paud)    : ${tkCount}`);
    console.log(`- Data Remaja & Anak Sekolah  : ${remajaCount} (27 Remaja + 29 Anak Sekolah RT 02)`);
    console.log(`- Data Dewasa (dewasa)        : ${dewasaCount}`);
    console.log(`- Data Lansia (lansia)        : ${lansiaCount}`);
    console.log(`- Data Ibu Hamil (ibu)        : ${hamilCount}`);
    console.log(`- Data Ibu Menyusui (ibu)     : ${menyusuiCount}`);
    console.log(`- Data Orang Tua (users_mobile): ${ortuInserted} akun unik (dari 63 relasi anak-ortu)`);
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error("❌ Gagal seed master data:", err);
  process.exit(1);
});
