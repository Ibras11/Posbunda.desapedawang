import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/serverSession";

const MAX_MESSAGE_LENGTH = 1000;
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

type TableSummary = {
  tabel: string;
  jumlah: number;
  kolom: string[];
};

const SENSITIVE_COLUMNS = new Set([
  "password",
  "nik",
  "no_hp",
  "no_telepon",
  "email",
  "alamat",
]);

async function fetchTableSummary(tabel: string): Promise<TableSummary> {
  try {
    const [countRows] = await pool.query<any[]>(
      `SELECT COUNT(*) as jumlah FROM \`${tabel}\``,
    );
    const jumlah = Number(countRows?.[0]?.jumlah ?? 0);

    const [colRows] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
       ORDER BY ORDINAL_POSITION`,
      [tabel],
    );
    const kolom = (Array.isArray(colRows) ? colRows : [])
      .map((row) => String(row.COLUMN_NAME))
      .filter((name) => !SENSITIVE_COLUMNS.has(name.toLowerCase()));

    return { tabel, jumlah, kolom };
  } catch {
    return { tabel, jumlah: 0, kolom: [] };
  }
}

type GroupCount = { label: string; jumlah: number };

async function fetchGroupCounts(
  tabel: string,
  kolom: string,
): Promise<GroupCount[]> {
  try {
    const [rows] = await pool.query<any[]>(
      `SELECT \`${kolom}\` AS label, COUNT(*) AS jumlah
       FROM \`${tabel}\` GROUP BY \`${kolom}\``,
    );
    return (Array.isArray(rows) ? rows : [])
      .map((row) => {
        const label = String(row.label ?? "").trim();
        return {
          label: label || "Tidak diisi",
          jumlah: Number(row.jumlah) || 0,
        };
      })
      .sort((a, b) => b.jumlah - a.jumlah);
  } catch {
    return [];
  }
}

async function fetchUpcomingJadwal(limit = 5) {
  try {
    const [rows] = await pool.query<any[]>(
      `SELECT nama_kegiatan, kategori, tanggal, jam, jam_selesai, lokasi
       FROM jadwal
       WHERE tanggal >= CURDATE()
       ORDER BY tanggal ASC, jam ASC
       LIMIT ?`,
      [limit],
    );
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

async function fetchSettings() {
  try {
    const [rows] = await pool.query<any[]>(
      `SELECT alamat, no_wa, email, jam_pelayanan
       FROM pengaturan ORDER BY id ASC LIMIT 1`,
    );
    return rows?.[0] ?? null;
  } catch {
    return null;
  }
}

type StuntingThresholds = {
  L: Array<{ mulai: number; sd: number }>;
  P: Array<{ mulai: number; sd: number }>;
};

async function loadStuntingThresholds(): Promise<StuntingThresholds> {
  const result: StuntingThresholds = { L: [], P: [] };
  try {
    const [rows] = await pool.query<any[]>(
      `SELECT jenis_kelamin, usia_bulan_mulai, nilai_sd_m2
       FROM pengaturan_stunting
       WHERE aktif = 1
       ORDER BY usia_bulan_mulai ASC`,
    );
    for (const row of Array.isArray(rows) ? rows : []) {
      const entry = {
        mulai: Number(row.usia_bulan_mulai) || 0,
        sd: Number(row.nilai_sd_m2) || 0,
      };
      const gender = String(row.jenis_kelamin ?? "").toUpperCase();
      if (gender === "L" || gender === "ALL") result.L.push(entry);
      if (gender === "P" || gender === "ALL") result.P.push(entry);
    }
  } catch {
    // Abaikan bila tabel patokan belum tersedia.
  }
  return result;
}

function monthsBetween(birth: Date, measure: Date) {
  let months =
    (measure.getFullYear() - birth.getFullYear()) * 12 +
    (measure.getMonth() - birth.getMonth());
  if (measure.getDate() < birth.getDate()) months -= 1;
  return Math.max(months, 0);
}

function statusFromThreshold(
  thresholds: Array<{ mulai: number; sd: number }>,
  ageMonths: number,
  tinggi: number,
) {
  if (!thresholds.length || !Number.isFinite(tinggi) || tinggi <= 0) {
    return "Belum Ada Data" as const;
  }
  let threshold = thresholds[0].sd;
  for (const row of thresholds) {
    if (ageMonths >= row.mulai) threshold = row.sd;
    else break;
  }
  if (tinggi < threshold) return "Stunting" as const;
  if (tinggi < threshold + 3.4) return "Resiko" as const;
  return "Normal" as const;
}

async function getActiveBalitaRows() {
  const [archiveColumns] = await pool.query<any[]>(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'balita'
       AND COLUMN_NAME = 'dipindahkan_ke'`,
  );
  const activeFilter = archiveColumns.length
    ? "WHERE dipindahkan_ke IS NULL"
    : "";
  const [rows] = await pool.query<any[]>(`SELECT * FROM balita ${activeFilter}`);
  return rows;
}

async function fetchStuntingSummary(totalBalita: number) {
  const thresholds = await loadStuntingThresholds();
  const counts = { Normal: 0, Resiko: 0, Stunting: 0 };
  let measured = 0;

  try {
    const balitaRows = await getActiveBalitaRows();
    const [growthRows] = await pool.query<any[]>(
      `SELECT * FROM pertumbuhan
       WHERE id IN (SELECT MAX(p2.id) FROM pertumbuhan p2 GROUP BY p2.balitaId)`,
    );

    const latestByBalita = new Map<string, any>();
    for (const row of Array.isArray(growthRows) ? growthRows : []) {
      const key = String(
        row.balitaId ?? row.balita_id ?? row.id_balita ?? "",
      );
      if (key) latestByBalita.set(key, row);
    }

    for (const balita of Array.isArray(balitaRows) ? balitaRows : []) {
      const growth = latestByBalita.get(String(balita.id));
      if (!growth) continue;

      const birth = new Date(
        balita.tglLahir ?? balita.tgl_lahir ?? balita.tanggal_lahir ?? "",
      );
      const measure = new Date(
        growth.tanggal ?? growth.tgl_ukur ?? growth.tglUkur ?? "",
      );
      const tinggi = Number(growth.tinggi ?? growth.tb ?? growth.tinggi_badan);
      if (isNaN(birth.getTime()) || isNaN(measure.getTime())) continue;

      const gender = balita.jenisKelamin ?? balita.jenis_kelamin ?? "";
      const isGirl = /^(f|p|perempuan|female|wanita)$/i.test(String(gender));
      const status = statusFromThreshold(
        isGirl ? thresholds.P : thresholds.L,
        monthsBetween(birth, measure),
        tinggi,
      );
      if (status === "Belum Ada Data") continue;
      counts[status] += 1;
      measured += 1;
    }
  } catch {
    // Abaikan bila data pertumbuhan belum tersedia.
  }

  return {
    ...counts,
    "Belum Ada Data": Math.max(totalBalita - measured, 0),
    total: totalBalita,
  };
}

/**
 * Daftar tabel profil yang boleh dicari berdasarkan nama.
 * Nama tabel dan kolom di-hardcode (whitelist) agar tidak bisa SQL injection.
 */
type ProfileTable = {
  tabel: string;
  label: string;
  nameColumns: string[];
  fields: string[];
};

const PROFILE_TABLES: ProfileTable[] = [
  {
    tabel: "balita",
    label: "Balita",
    nameColumns: ["nama", "namaIbu"],
    fields: [
      "id",
      "nama",
      "nik",
      "jenisKelamin",
      "jenis_kelamin",
      "tglLahir",
      "umur",
      "namaIbu",
      "alamat",
      "lila",
    ],
  },
  {
    tabel: "ibu",
    label: "Ibu",
    nameColumns: ["nama"],
    fields: [
      "id",
      "nama",
      "nik",
      "usia",
      "status",
      "hpht",
      "noHp",
      "alamat",
    ],
  },
  {
    tabel: "lansia",
    label: "Lansia",
    nameColumns: ["nama"],
    fields: [
      "id",
      "nama",
      "nik",
      "usia",
      "alamat",
      "noHp",
      "bb",
      "tb",
      "lp",
      "tensi",
      "gula_darah",
      "asam_urat",
      "kolesterol",
    ],
  },
  {
    tabel: "praremaja",
    label: "Praremaja",
    nameColumns: ["nama"],
    fields: [
      "id",
      "nama",
      "nik",
      "jenis_kelamin",
      "tgl_lahir",
      "usia",
      "tb",
      "bb",
      "tensi",
      "lp",
      "lla",
      "tbc",
      "alamat",
      "keterangan",
    ],
  },
  {
    tabel: "remaja",
    label: "Remaja",
    nameColumns: ["nama"],
    fields: [
      "id",
      "nama",
      "nik",
      "jenis_kelamin",
      "tgl_lahir",
      "usia",
      "tb",
      "bb",
      "tensi",
      "lp",
      "lla",
      "tfu",
      "tb_u",
      "tbc",
      "alamat",
      "keterangan",
    ],
  },
  {
    tabel: "sekolah",
    label: "Sekolah",
    nameColumns: ["nama"],
    fields: [
      "id",
      "nama",
      "nik",
      "jenjang_sekolah",
      "jenis_kelamin",
      "tgl_lahir",
      "usia",
      "tb",
      "bb",
      "tensi",
      "lp",
      "lla",
      "tbc",
      "alamat",
      "keterangan",
    ],
  },
  {
    tabel: "dewasa",
    label: "Dewasa",
    nameColumns: ["nama"],
    fields: [
      "id",
      "nama",
      "nik",
      "usia",
      "jenis_kelamin",
      "tgl_lahir",
      "bb",
      "tb",
      "lp",
      "tensi",
      "gula_darah",
      "asam_urat",
      "kolesterol",
      "alamat",
      "tbc",
      "lila",
      "keterangan",
    ],
  },
  {
    tabel: "tk_paud",
    label: "TK/PAUD",
    nameColumns: ["nama", "nama_orang_tua"],
    fields: [
      "id",
      "nama",
      "nik",
      "jenis_kelamin",
      "tgl_lahir",
      "umur",
      "jenjang",
      "nama_sekolah",
      "nama_orang_tua",
      "alamat",
      "bb",
      "tb",
      "lila",
    ],
  },
  {
    tabel: "petugas_posyandu",
    label: "Petugas Posyandu",
    nameColumns: ["nama_lengkap"],
    fields: [
      "id",
      "nama_lengkap",
      "nik",
      "profesi",
      "jabatan",
      "pos_tugas",
      "status_aktif",
    ],
  },
  {
    tabel: "users_mobile",
    label: "Akun Orang Tua",
    nameColumns: ["nama_lengkap"],
    fields: ["id", "nama_lengkap", "alamat", "no_hp"],
  },
];

const STOPWORDS = new Set([
  "yang",
  "untuk",
  "dengan",
  "dari",
  "atau",
  "dan",
  "cari",
  "carikan",
  "tolong",
  "minta",
  "info",
  "informasi",
  "data",
  "profil",
  "nama",
  "orang",
  "siapa",
  "saja",
  "berapa",
  "jumlah",
  "adalah",
  "apa",
  "apakah",
  "bagaimana",
  "gimana",
  "di",
  "ke",
  "ini",
  "itu",
  "saya",
  "mau",
  "ingin",
  "tahu",
  "tentang",
  "detail",
  "lengkap",
  "semua",
  "ada",
  "bisa",
  "bantu",
  "bantuan",
  "dapat",
  "kasih",
  "berikan",
  "tampilkan",
  "lihat",
  "menampilkan",
  "punya",
  "milik",
  "coba",
  "sekitar",
  "bernama",
  "namanya",
  "lansia",
  "balita",
  "ibu",
  "remaja",
  "dewasa",
  "paud",
  "tk",
  "petugas",
  "posyandu",
  "kader",
  "hamil",
  "menyusui",
  "terdaftar",
  "database",
  "sistem",
  "aplikasi",
  "posbunda",
  "pedawang",
  "desa",
]);

const MASKED_FIELDS = new Set(["nik", "nohp", "email", "password"]);

function extractSearchTokens(message: string): string[] {
  const tokens = message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
  return Array.from(new Set(tokens)).slice(0, 8);
}

function sanitizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const lower = key.toLowerCase();
    if (lower === "password" || lower === "email") continue;
    if (MASKED_FIELDS.has(lower)) {
      const text = String(value ?? "").trim();
      clean[key] = text.length > 4 ? `****${text.slice(-4)}` : "****";
      continue;
    }
    clean[key] = value;
  }
  return clean;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value);
}

function formatRecord(data: Record<string, unknown>): string {
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${formatValue(value)}`)
    .join("; ");
}

type ProfileMatch = {
  label: string;
  score: number;
  tabel: string;
  id: unknown;
  data: Record<string, unknown>;
};

async function searchProfiles(
  message: string,
  role: string,
): Promise<string> {
  const tokens = extractSearchTokens(message);
  if (tokens.length === 0) return "";

  const tables = PROFILE_TABLES.filter(
    (table) =>
      !(role === "petugas_posyandu" && table.tabel === "petugas_posyandu"),
  );
  const matches: ProfileMatch[] = [];
  const tableNames = tables.map((table) => table.tabel);
  const [columnRows] = await pool.query<any[]>(
    `SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN (${tableNames.map(() => "?").join(", ")})`,
    tableNames,
  );
  const columnsByTable = new Map<string, Set<string>>();
  for (const column of columnRows) {
    const columns = columnsByTable.get(column.TABLE_NAME) ?? new Set<string>();
    columns.add(String(column.COLUMN_NAME).toLowerCase());
    columnsByTable.set(column.TABLE_NAME, columns);
  }

  for (const table of tables) {
    try {
      const clauses: string[] = [];
      const params: string[] = [];
      for (const token of tokens) {
        for (const column of table.nameColumns) {
          clauses.push(`LOWER(\`${column}\`) LIKE ?`);
          params.push(`%${token}%`);
        }
      }
      const fields = table.fields.map((field) => `\`${field}\``).join(", ");
      const activeFilter = columnsByTable
        .get(table.tabel)
        ?.has("dipindahkan_ke")
        ? "AND dipindahkan_ke IS NULL"
        : "";
      const [rows] = await pool.query<any[]>(
        `SELECT ${fields} FROM \`${table.tabel}\`
         WHERE (${clauses.join(" OR ")}) ${activeFilter} LIMIT 15`,
        params,
      );

      const scored = (Array.isArray(rows) ? rows : [])
        .map((row) => {
          const haystack = table.nameColumns
            .map((column) => String(row[column] ?? "").toLowerCase())
            .join(" ");
          const score = tokens.reduce(
            (acc, token) => acc + (haystack.includes(token) ? 1 : 0),
            0,
          );
          return { row, score };
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      for (const item of scored) {
        matches.push({
          label: table.label,
          score: item.score,
          tabel: table.tabel,
          id: item.row.id,
          data: sanitizeRow(item.row),
        });
      }
    } catch {
      // Lewati tabel yang tidak tersedia / gagal dibaca.
    }
  }

  if (matches.length === 0) return "";

  matches.sort((a, b) => b.score - a.score);
  const top = matches.slice(0, 10);

  const lines: string[] = [
    "",
    "HASIL PENCARIAN PROFIL (berdasarkan nama, data sensitif disamarkan):",
  ];
  top.forEach((match, index) => {
    lines.push(`${index + 1}. [${match.label}] ${formatRecord(match.data)}`);
  });

  const balitaMatches = top
    .filter((match) => match.tabel === "balita")
    .slice(0, 3);
  for (const match of balitaMatches) {
    try {
      const [growth] = await pool.query<any[]>(
        `SELECT tanggal, berat, tinggi, lingkarKepala, lila
         FROM pertumbuhan WHERE balitaId = ? ORDER BY tanggal DESC LIMIT 5`,
        [match.id],
      );
      if (Array.isArray(growth) && growth.length > 0) {
        const rows = growth.map((row) => formatRecord(row)).join(" | ");
        lines.push(
          `   Riwayat pertumbuhan ${formatValue(match.data.nama)}: ${rows}`,
        );
      }

      const [immunization] = await pool.query<any[]>(
        `SELECT jenis, tanggal, petugas
         FROM imunisasi WHERE balitaId = ? ORDER BY tanggal DESC LIMIT 10`,
        [match.id],
      );
      if (Array.isArray(immunization) && immunization.length > 0) {
        const rows = immunization.map((row) => formatRecord(row)).join(" | ");
        lines.push(
          `   Riwayat imunisasi ${formatValue(match.data.nama)}: ${rows}`,
        );
      }
    } catch {
      // Abaikan bila data riwayat tidak tersedia.
    }
  }

  return lines.join("\n");
}

const KNOWLEDGE_BASE = [
  "PANDUAN FITUR APLIKASI:",
  "- Dashboard: ringkasan jumlah data warga dan grafik pemantauan.",
  "- Data Balita: identitas balita, riwayat pertumbuhan (berat, tinggi, lingkar kepala, LILA), dan imunisasi.",
  "- Data Ibu: ibu dengan status Hamil, Menyusui, dan Nifas; termasuk HPHT, usia, dan alamat.",
  "- Data Remaja, Dewasa, Lansia: pemeriksaan antropometri (TB, BB, lingkar perut, LILA), tekanan darah, gula darah, asam urat, kolesterol, serta status TBC.",
  "- Data TK/PAUD: data anak jenjang sekolah beserta berat dan tinggi badan.",
  "- Warga (Lacak NIK): pencarian riwayat warga lintas kategori memakai NIK 16 digit (menu internal setelah login).",
  "- KMS Online: cek status gizi balita (Normal, Resiko, Stunting) berdasarkan indeks TB/U.",
  "- Jadwal: jadwal kegiatan Posyandu beserta lokasi dan jam.",
  "- Artikel, Petugas, dan Pengaturan: konten landing page, data petugas, serta kontak dan jam pelayanan.",
  "ISTILAH PENTING:",
  "- KMS: Kartu Menuju Sehat, pemantauan tumbuh kembang balita.",
  "- Stunting: kondisi tinggi badan anak di bawah standar (TB/U) menurut usia.",
  "- Status gizi KMS: Normal, Resiko (mendekati batas), Stunting, atau Belum Ada Data.",
  "- HPHT: Hari Pertama Haid Terakhir, acuan perkiraan usia kehamilan.",
  "- LILA: Lingkar Lengan Atas; LP: Lingkar Perut; TB/U: Tinggi Badan menurut Umur.",
];

async function buildDbContext({
  profileContext,
  role,
}: {
  profileContext: string;
  role: string | null;
}): Promise<string> {
  const tabelPenting = [
    "balita",
    "ibu",
    "pertumbuhan",
    "imunisasi",
    "jadwal",
    "users_mobile",
    "lansia",
    "remaja",
    "dewasa",
    "tk_paud",
    "pengaturan_stunting",
    "pengaturan",
  ];

  const summaries: TableSummary[] = [];
  for (const tabel of tabelPenting) {
    summaries.push(await fetchTableSummary(tabel));
  }

  const countOf = (tabel: string) =>
    summaries.find((summary) => summary.tabel === tabel)?.jumlah ?? 0;

  const [ibuStatus, remajaTbc, stunting, jadwal, settings] = await Promise.all(
    [
      fetchGroupCounts("ibu", "status"),
      fetchGroupCounts("remaja", "tbc"),
      fetchStuntingSummary(countOf("balita")),
      fetchUpcomingJadwal(5),
      fetchSettings(),
    ],
  );

  const lines: string[] = [
    "KONTEKS DATA DATABASE POS BUNDA DESA PEDAWANG:",
    `Peran pengguna saat ini: ${role ?? "belum login"}.`,
    "",
    "=== RINGKASAN JUMLAH DATA ===",
  ];

  for (const summary of summaries) {
    lines.push(`- ${summary.tabel}: ${summary.jumlah} data`);
    if (summary.kolom.length > 0) {
      lines.push(`  Kolom tersedia: ${summary.kolom.join(", ")}`);
    }
  }

  lines.push("", "=== STATUS IBU (Hamil/Menyusui/Nifas) ===");
  if (ibuStatus.length > 0) {
    lines.push(
      ibuStatus
        .map((item) => `- ${item.label}: ${item.jumlah} orang`)
        .join("\n"),
    );
  } else {
    lines.push("- Belum ada data status ibu.");
  }

  lines.push("", "=== STATUS TBC REMAJA ===");
  if (remajaTbc.length > 0) {
    lines.push(
      remajaTbc
        .map((item) => `- ${item.label}: ${item.jumlah} orang`)
        .join("\n"),
    );
  } else {
    lines.push("- Belum ada data status TBC remaja.");
  }

  lines.push(
    "",
    "=== STATUS GIZI BALITA (TB/U, data ukur terakhir) ===",
    `- Total balita: ${stunting.total}`,
    `- Normal: ${stunting.Normal}`,
    `- Resiko: ${stunting.Resiko}`,
    `- Stunting: ${stunting.Stunting}`,
    `- Belum ada data ukur: ${stunting["Belum Ada Data"]}`,
  );

  lines.push("", "=== JADWAL POSYANDU MENDATANG ===");
  if (jadwal.length > 0) {
    for (const item of jadwal) {
      const parts = [
        formatValue(item.tanggal),
        item.jam ? `jam ${formatValue(item.jam)}` : "",
        item.nama_kegiatan ? formatValue(item.nama_kegiatan) : "",
        item.kategori ? `(${formatValue(item.kategori)})` : "",
        item.lokasi ? `di ${formatValue(item.lokasi)}` : "",
      ].filter(Boolean);
      lines.push(`- ${parts.join(" ")}`);
    }
  } else {
    lines.push("- Belum ada jadwal mendatang yang tercatat.");
  }

  lines.push("", "=== PENGATURAN PELAYANAN ===");
  if (settings) {
    lines.push(`- Alamat: ${formatValue(settings.alamat)}`);
    lines.push(`- WhatsApp: ${formatValue(settings.no_wa)}`);
    lines.push(`- Email: ${formatValue(settings.email)}`);
    lines.push(`- Jam pelayanan: ${formatValue(settings.jam_pelayanan)}`);
  } else {
    lines.push("- Pengaturan pelayanan belum tersedia.");
  }

  lines.push("", ...KNOWLEDGE_BASE);

  if (profileContext) {
    lines.push(profileContext);
  }

  lines.push(
    "",
    "ATURAN JAWABAN:",
    "1. Jawab dalam Bahasa Indonesia yang ramah, jelas, dan ringkas.",
    "2. Susun jawaban rapi: pembuka singkat, lalu poin-poin (-) atau penomoran bila ada beberapa data. Gunakan **teks tebal** hanya untuk label penting.",
    "3. Gunakan hanya konteks data di atas. Jangan mengarang angka, nama, atau diagnosis.",
    "4. Bila diminta ringkasan, sebutkan angka kunci (jumlah data, status gizi, status ibu, jadwal) lalu beri tafsir singkat.",
    "5. Bila ada hasil pencarian profil, rangkum per orang dalam poin: kategori, nama, dan data kesehatan relevan. NIK/No. HP sudah disamarkan, jangan meminta data sensitif.",
    "6. Bila data tidak tersedia, katakan jujur dan arahkan ke menu admin yang sesuai (mis. Data Balita, Data Ibu, Warga/Lacak NIK, KMS Online).",
    "7. Jangan meminta NIK lengkap lewat chat; arahkan ke menu Warga (Lacak NIK) untuk pencarian internal.",
    "8. Jawaban bersifat referensi administratif, bukan diagnosis medis. Sarankan konsultasi tenaga kesehatan untuk keputusan klinis.",
    "9. Hindari tabel markdown yang lebar; cukup poin atau baris singkat yang mudah dibaca.",
    "10. Jangan menyalin konteks mentah; olah menjadi jawaban yang terstruktur dan mudah dipahami.",
  );

  return lines.join("\n");
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

  if (!apiKey) {
    return NextResponse.json(
      { error: "Konfigurasi AI belum tersedia di server." },
      { status: 500 },
    );
  }

  let body: { message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  }

  const userMessage: string = typeof body.message === "string" ? body.message : "";

  if (!userMessage || userMessage.trim().length === 0) {
    return NextResponse.json({ error: "Pesan tidak boleh kosong" }, { status: 400 });
  }

  if (userMessage.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Pesan terlalu panjang (maks ${MAX_MESSAGE_LENGTH} karakter)` },
      { status: 400 },
    );
  }

  if (/\d{16}/.test(userMessage)) {
    return NextResponse.json(
      {
        error:
          "Jangan kirim NIK melalui chatbot. Gunakan menu Warga (Lacak NIK) setelah login.",
      },
      { status: 400 },
    );
  }

  let role: string | null = null;
  try {
    const session = await getServerSession(request);
    role = session?.role ?? null;
  } catch {
    role = null;
  }

  let profileContext = "";
  if (role) {
    try {
      profileContext = await searchProfiles(userMessage, role);
    } catch {
      profileContext = "";
    }
  }

  const dbContext = await buildDbContext({ profileContext, role });

  try {
    const groqRes = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1200,
        ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
        messages: [
          {
            role: "system",
            content: dbContext,
          },
          {
            role: "user",
            content: userMessage.trim(),
          },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errorText = await groqRes.text();
      return NextResponse.json(
        { error: `Gagal menghubungi layanan AI: ${errorText}` },
        { status: 502 },
      );
    }

    const data = await groqRes.json();
    const reply =
      String(data?.choices?.[0]?.message?.content ?? "").trim() ||
      "Maaf, tidak ada respons dari AI.";

    return NextResponse.json({ reply });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
