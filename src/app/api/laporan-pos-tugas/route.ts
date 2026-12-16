import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/serverSession";

async function ensureTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS petugas_posyandu (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama_lengkap VARCHAR(100) NOT NULL,
        profesi VARCHAR(50),
        no_hp VARCHAR(20),
        password VARCHAR(255),
        pos_tugas VARCHAR(100),
        foto_profil VARCHAR(255),
        status_aktif TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  } catch {}

  
  try {
    const [colsBalita] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'balita'`,
    );
    const balitaColumns = new Set(colsBalita.map((column: any) => column.COLUMN_NAME));
    if (balitaColumns.size > 0 && !balitaColumns.has("petugas_id")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN petugas_id INT`);
    }
    if (balitaColumns.size > 0 && !balitaColumns.has("dipindahkan_ke")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN dipindahkan_ke VARCHAR(30) NULL`);
    }
    if (balitaColumns.size > 0 && !balitaColumns.has("dipindahkan_pada")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN dipindahkan_pada TIMESTAMP NULL`);
    }
  } catch {}

  try {
    const [colsIbu] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ibu'`,
    );
    if (colsIbu.length > 0 && !new Set(colsIbu.map((c: any) => c.COLUMN_NAME)).has("petugas_id")) {
      await pool.query(`ALTER TABLE ibu ADD COLUMN petugas_id INT`);
    }
  } catch {}
}

async function getWhoStandards() {
  try {
    const [rows] = await pool.query<any[]>(
      `SELECT jenis_kelamin, usia_bulan_mulai as umur, nilai_sd_m2 as sd_m2
       FROM pengaturan_stunting WHERE aktif = 1`,
    );
    const boy: Record<number, number> = {};
    const girl: Record<number, number> = {};
    for (const s of rows as any[]) {
      const jk = String(s.jenis_kelamin || "").toUpperCase();
      const umur = Number(s.umur);
      const sdM2 = Number(s.sd_m2);
      if (isNaN(umur) || isNaN(sdM2)) continue;
      if (jk === "L") boy[umur] = sdM2;
      else if (jk === "P" || jk === "F") girl[umur] = sdM2;
    }
    return { boy, girl };
  } catch {
    return { boy: {} as Record<number, number>, girl: {} as Record<number, number> };
  }
}

function ageInMonths(birth: any, measure: any): number {
  if (!birth || !measure) return 0;
  const d1 = new Date(birth);
  const d2 = new Date(measure);
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
  let months =
    (d2.getFullYear() - d1.getFullYear()) * 12 +
    (d2.getMonth() - d1.getMonth());
  if (d2.getDate() < d1.getDate()) months -= 1;
  return months < 0 ? 0 : months;
}

function getThreshold(
  map: Record<number, number>,
  allAges: number[],
  ageMonths: number,
): number {
  if (Object.keys(map).length === 0) return 0;
  let threshold = map[0] ?? 0;
  for (const m of allAges) {
    if (ageMonths >= m) threshold = map[m] ?? threshold;
    else break;
  }
  return threshold;
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session || session.role === "petugas_posyandu") {
      return NextResponse.json(
        { error: "Akses laporan tidak diizinkan" },
        { status: 403 },
      );
    }

    await ensureTables();

    
    let posRows: any[] = [];
    try {
      const [rows] = await pool.query<any[]>(
        `SELECT pos_tugas FROM petugas_posyandu
         WHERE pos_tugas IS NOT NULL AND TRIM(pos_tugas) <> ''
         GROUP BY pos_tugas
         ORDER BY pos_tugas ASC`,
      );
      posRows = rows as any[];
    } catch {
      posRows = [];
    }

    
    let allBalita: any[] = [];
    try {
      const [rows] = await pool.query<any[]>(
        `SELECT * FROM balita WHERE dipindahkan_ke IS NULL`,
      );
      allBalita = (rows as any[]).map((b) => ({
        id: b.id,
        tglLahir: b.tglLahir ?? b.tgl_lahir ?? b.tanggal_lahir,
        jenisKelamin: b.jenisKelamin ?? b.jenis_kelamin,
        petugas_id: b.petugas_id ?? b.petugasId,
      }));
    } catch {
      allBalita = [];
    }

    let allIbu: any[] = [];
    try {
      const [rows] = await pool.query<any[]>(`SELECT * FROM ibu`);
      allIbu = (rows as any[]).map((i) => ({
        id: i.id,
        petugas_id: i.petugas_id ?? i.petugasId,
      }));
    } catch {
      allIbu = [];
    }

    let allPertumbuhan: any[] = [];
    try {
      const [rows] = await pool.query<any[]>(`SELECT balitaId, tinggi, tanggal FROM pertumbuhan`);
      allPertumbuhan = rows as any[];
    } catch {
      allPertumbuhan = [];
    }

    const { boy, girl } = await getWhoStandards();
    const allAges = Array.from(
      new Set([...Object.keys(boy).map(Number), ...Object.keys(girl).map(Number)]),
    ).sort((a, b) => a - b);

    
    const latestPertumbuhan: Record<number, any> = {};
    for (const p of allPertumbuhan) {
      const bid = Number(p.balitaId);
      if (!bid) continue;
      if (!latestPertumbuhan[bid] || new Date(p.tanggal) > new Date(latestPertumbuhan[bid].tanggal)) {
        latestPertumbuhan[bid] = p;
      }
    }

    
    const stuntingBalitaIds = new Set<number>();
    for (const b of allBalita) {
      const p = latestPertumbuhan[Number(b.id)];
      const tinggi = Number(p?.tinggi);
      if (!tinggi || tinggi <= 0 || !b.tglLahir) continue;
      const isGirl = /^(f|p|perempuan|female|wanita)$/i.test(String(b.jenisKelamin || ""));
      const age = ageInMonths(b.tglLahir, p?.tanggal);
      const threshold = getThreshold(isGirl ? girl : boy, allAges, age);
      if (threshold > 0 && tinggi < threshold) stuntingBalitaIds.add(Number(b.id));
    }

    
    const stuntingByPetugas: Record<number, number> = {};
    for (const b of allBalita) {
      if (stuntingBalitaIds.has(Number(b.id)) && b.petugas_id != null) {
        const pid = Number(b.petugas_id);
        if (!isNaN(pid)) stuntingByPetugas[pid] = (stuntingByPetugas[pid] || 0) + 1;
      }
    }

    const laporan = await Promise.all(
      posRows.map(async (row) => {
        const posTugas = row.pos_tugas;

        let idList: number[] = [];
        try {
          const [petugasIds] = await pool.query<any[]>(
            `SELECT id FROM petugas_posyandu WHERE pos_tugas = ?`,
            [posTugas],
          );
          idList = (petugasIds as any[]).map((p) => Number(p.id)).filter((n) => !isNaN(n));
        } catch {}

        const idSet = new Set(idList);
        let jumlahBalita = 0;
        let jumlahIbu = 0;
        let jumlahStunting = 0;

        if (idSet.size > 0) {
          jumlahBalita = allBalita.filter((b) => b.petugas_id != null && idSet.has(Number(b.petugas_id))).length;
          jumlahIbu = allIbu.filter((i) => i.petugas_id != null && idSet.has(Number(i.petugas_id))).length;
          for (const pid of idList) {
            jumlahStunting += stuntingByPetugas[pid] || 0;
          }
        }

        return {
          pos_tugas: posTugas,
          jumlah_balita: jumlahBalita,
          jumlah_ibu: jumlahIbu,
          jumlah_stunting: jumlahStunting,
        };
      }),
    );

    const summary = {
      total_pos: laporan.length,
      total_balita: laporan.reduce((a, c) => a + c.jumlah_balita, 0),
      total_ibu: laporan.reduce((a, c) => a + c.jumlah_ibu, 0),
      total_stunting: laporan.reduce((a, c) => a + c.jumlah_stunting, 0),
    };

    return NextResponse.json({ data: laporan, summary });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
