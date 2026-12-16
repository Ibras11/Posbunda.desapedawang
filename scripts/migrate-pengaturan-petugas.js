const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

const DEFAULT_JADWAL_RUTIN = [
  {
    judul: "Penimbangan & Pengukuran Balita",
    waktu: "Setiap Minggu ke-2 • 08:00 – 11:00 WIB",
    keterangan:
      "Penimbangan berat badan, pengukuran tinggi/panjang badan, lingkar kepala, dan LILA.",
    icon: "balita",
  },
  {
    judul: "Pelayanan Imunisasi Dasar & Lanjutan",
    waktu: "Setiap Minggu ke-2 • 08:30 – 11:30 WIB",
    keterangan:
      "Pemberian imunisasi dasar lengkap bayi & balita bersama Bidan Desa.",
    icon: "imunisasi",
  },
  {
    judul: "Pemeriksaan Ibu Hamil & Menyusui",
    waktu: "Setiap Minggu ke-3 • 08:00 – 11:00 WIB",
    keterangan:
      "Pemeriksaan tensi, LILA, TFU, pemberian TTD, serta konsultasi kehamilan & ASI.",
    icon: "ibu",
  },
  {
    judul: "Senam Lansia & Cek Laboratorium",
    waktu: "Setiap Minggu ke-4 • 07:30 – 10:30 WIB",
    keterangan:
      "Senam kebugaran lansia, cek tekanan darah, gula darah, asam urat, dan kolesterol.",
    icon: "lansia",
  },
];

async function main() {
  loadEnv();
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "posbunda",
  });

  try {
    // 1. Ensure pengaturan.jadwal_rutin
    const [pCols] = await conn.query("SHOW COLUMNS FROM pengaturan LIKE 'jadwal_rutin'");
    if (pCols.length === 0) {
      await conn.query("ALTER TABLE pengaturan ADD COLUMN jadwal_rutin LONGTEXT NULL");
      console.log("Added column pengaturan.jadwal_rutin");
    } else {
      console.log("Column pengaturan.jadwal_rutin already exists");
    }

    const [pRows] = await conn.query("SELECT id, jadwal_rutin FROM pengaturan ORDER BY id ASC LIMIT 1");
    if (pRows.length === 0) {
      await conn.query(
        "INSERT INTO pengaturan (alamat, no_wa, email, jam_pelayanan, jadwal_rutin) VALUES (?, ?, ?, ?, ?)",
        [
          "Balai Desa Pedawang, Kec. Karanganyar, Kab. Pekalongan",
          "6281234567890",
          "posyandu.pedawang@desa.id",
          "Setiap Tanggal 10 & 15, Pukul 08.00 - 11.30 WIB",
          JSON.stringify(DEFAULT_JADWAL_RUTIN),
        ]
      );
      console.log("Inserted default pengaturan row with jadwal_rutin");
    } else if (!pRows[0].jadwal_rutin || String(pRows[0].jadwal_rutin).trim() === "") {
      await conn.query("UPDATE pengaturan SET jadwal_rutin = ? WHERE id = ?", [
        JSON.stringify(DEFAULT_JADWAL_RUTIN),
        pRows[0].id,
      ]);
      console.log("Populated default jadwal_rutin on pengaturan id=" + pRows[0].id);
    } else {
      console.log("pengaturan.jadwal_rutin already populated");
    }

    // 2. Ensure petugas_posyandu.username
    const [uCols] = await conn.query("SHOW COLUMNS FROM petugas_posyandu LIKE 'username'");
    if (uCols.length === 0) {
      await conn.query("ALTER TABLE petugas_posyandu ADD COLUMN username VARCHAR(100) NULL AFTER nama_lengkap");
      console.log("Added column petugas_posyandu.username");
    } else {
      console.log("Column petugas_posyandu.username already exists");
    }

    // Populate username from pos_tugas (e.g. "pos 1" .. "pos 8") where empty
    const [petugasRows] = await conn.query(
      "SELECT id, nama_lengkap, username, pos_tugas FROM petugas_posyandu ORDER BY id ASC"
    );
    let updatedCount = 0;
    for (const row of petugasRows) {
      if (!row.username || String(row.username).trim() === "") {
        const pos = String(row.pos_tugas || "").trim();
        const generated = pos ? pos.toLowerCase() : String(row.nama_lengkap || "").trim().toLowerCase();
        await conn.query("UPDATE petugas_posyandu SET username = ? WHERE id = ?", [generated, row.id]);
        updatedCount++;
      }
    }
    console.log(`Updated username for ${updatedCount} petugas rows (total: ${petugasRows.length})`);

    // Print summary
    const [summary] = await conn.query(
      "SELECT username, pos_tugas, COUNT(*) AS jumlah FROM petugas_posyandu GROUP BY username, pos_tugas ORDER BY pos_tugas ASC"
    );
    console.log("Petugas summary:", summary);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
