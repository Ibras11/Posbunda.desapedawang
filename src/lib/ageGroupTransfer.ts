import { calculateAgeYears } from "@/lib/age";
import pool from "@/lib/db";

const ageGroups = ["balita", "praremaja", "remaja", "dewasa", "lansia"] as const;
type AgeGroup = (typeof ageGroups)[number];

function normalizeBirthDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${value.getFullYear()}-${month}-${day}`;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value ?? "").trim());
  return match?.[1] ?? null;
}

function groupForAge(age: number): AgeGroup {
  if (age < 6) return "balita";
  if (age <= 12) return "praremaja";
  if (age <= 17) return "remaja";
  if (age <= 60) return "dewasa";
  return "lansia";
}

function normalizeGender(value: unknown): string | null {
  const gender = String(value ?? "").trim();
  if (!gender) return null;
  if (/^(p|f|perempuan|female|wanita)$/i.test(gender)) return "P";
  if (/^(l|m|laki-laki|male|pria)$/i.test(gender)) return "L";
  return gender;
}

function buildTransferValues(
  row: Record<string, any>,
  age: number,
  birthDate: string,
) {
  return {
    nama: row.nama ?? row.nama_lengkap ?? null,
    nik: row.nik ?? null,
    jenis_kelamin: normalizeGender(row.jenis_kelamin ?? row.jenisKelamin),
    tgl_lahir: birthDate,
    usia: age,
    bb: row.bb ?? null,
    tb: row.tb ?? null,
    lila: row.lila ?? row.lla ?? null,
    lla: row.lla ?? row.lila ?? null,
    lp: row.lp ?? null,
    tensi: row.tensi ?? null,
    gula_darah: row.gula_darah ?? null,
    asam_urat: row.asam_urat ?? null,
    kolesterol: row.kolesterol ?? null,
    tbc: row.tbc ?? null,
    alamat: row.alamat ?? null,
    keterangan: row.keterangan ?? null,
    tfu: row.tfu ?? null,
    tb_u: row.tb_u ?? null,
    petugas_id: row.petugas_id ?? null,
  };
}

export async function synchronizeAgeGroups() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const tableNames = ageGroups.map(() => "?").join(", ");
    const [columnRows] = await connection.query<any[]>(
      `SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (${tableNames})`,
      [...ageGroups],
    );
    const columnsByTable = new Map<string, Set<string>>();
    for (const column of columnRows) {
      const current =
        columnsByTable.get(column.TABLE_NAME) ?? new Set<string>();
      current.add(String(column.COLUMN_NAME).toLowerCase());
      columnsByTable.set(column.TABLE_NAME, current);
    }

    for (let pass = 0; pass < ageGroups.length; pass++) {
      let movedThisPass = 0;
      for (const source of ageGroups) {
        const sourceIndex = ageGroups.indexOf(source);
        const [rows] = await connection.query<any[]>(
          `SELECT * FROM \`${source}\`
           WHERE dipindahkan_ke IS NULL
           FOR UPDATE`,
        );
        for (const row of rows) {
          const birthDate = normalizeBirthDate(
            row.tglLahir ?? row.tgl_lahir ?? row.tanggal_lahir,
          );
          if (!birthDate) continue;
          const age = calculateAgeYears(birthDate);
          if (age === null) continue;

          const destination = groupForAge(age);
          if (ageGroups.indexOf(destination) <= sourceIndex) continue;

          const transferValues = buildTransferValues(row, age, birthDate);
          if (source === "balita") {
            const [growthRows] = await connection.query<any[]>(
              `SELECT berat, tinggi, lila FROM pertumbuhan
               WHERE balitaId = ? ORDER BY tanggal DESC, id DESC LIMIT 1`,
              [row.id],
            );
            const latestGrowth = growthRows[0];
            if (latestGrowth) {
              if (latestGrowth.berat !== null) transferValues.bb = latestGrowth.berat;
              if (latestGrowth.tinggi !== null) transferValues.tb = latestGrowth.tinggi;
              if (latestGrowth.lila !== null) {
                transferValues.lila = latestGrowth.lila;
                transferValues.lla = latestGrowth.lila;
              }
            }
          }

          const destinationColumns = columnsByTable.get(destination);
          if (!destinationColumns) {
            throw new Error(`Kolom tabel ${destination} tidak tersedia.`);
          }
          const entries = Object.entries(transferValues).filter(
            ([key, value]) => destinationColumns.has(key) && value !== undefined,
          );
          if (!entries.some(([key, value]) => key === "nama" && value)) {
            throw new Error(`Data ${source} tanpa nama tidak dapat dipindahkan.`);
          }

          const columnList = entries.map(([key]) => `\`${key}\``).join(", ");
          const placeholders = entries.map(() => "?").join(", ");
          await connection.query(
            `INSERT INTO \`${destination}\` (${columnList}) VALUES (${placeholders})`,
            entries.map(([, value]) => value),
          );
          await connection.query(
            `UPDATE \`${source}\`
             SET dipindahkan_ke = ?, dipindahkan_pada = CURRENT_TIMESTAMP
             WHERE id = ? AND dipindahkan_ke IS NULL`,
            [destination, row.id],
          );
          movedThisPass++;
        }
      }
      if (movedThisPass === 0) break;
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
