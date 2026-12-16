import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { calculateStatusGiziBalita } from "@/lib/kmsStatus";
import { getServerSession } from "@/lib/serverSession";

export const dynamic = "force-dynamic";

const recordTables = [
  "balita",
  "tk_paud",
  "praremaja",
  "remaja",
  "sekolah",
  "dewasa",
  "lansia",
  "ibu",
  "users_mobile",
] as const;
const schemaTables = [...recordTables, "pertumbuhan", "imunisasi"] as const;

const tableLabels: Record<(typeof recordTables)[number], string> = {
  balita: "Data Balita",
  tk_paud: "Data TK / PAUD",
  praremaja: "Data Praremaja",
  remaja: "Data Remaja",
  sekolah: "Data Sekolah",
  dewasa: "Data Dewasa",
  lansia: "Data Lansia",
  ibu: "Data Ibu",
  users_mobile: "Data Orang Tua / Warga",
};

function valueAsText(value: unknown) {
  if (value === null || value === undefined || value === "") return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function genderLabel(row: Record<string, any>) {
  const value = String(row.jenisKelamin ?? row.jenis_kelamin ?? "").trim();
  if (/^(p|f|perempuan|female|wanita)$/i.test(value)) return "Perempuan";
  if (/^(l|m|laki-laki|male|pria)$/i.test(value)) return "Laki-laki";
  return value;
}

function addStatus(
  status: string[],
  label: string,
  value: unknown,
  unit = "",
) {
  const text = valueAsText(value);
  if (text) status.push(`${label}: ${text}${unit}`);
}

function addBmi(status: string[], weight: unknown, height: unknown) {
  if (
    weight === null ||
    weight === undefined ||
    weight === "" ||
    height === null ||
    height === undefined ||
    height === ""
  ) {
    return;
  }
  const weightKg = Number(weight);
  const heightCm = Number(height);
  if (
    !Number.isFinite(weightKg) ||
    weightKg <= 0 ||
    !Number.isFinite(heightCm) ||
    heightCm <= 0
  ) {
    return;
  }
  const bmi = weightKg / (heightCm / 100) ** 2;
  status.push(`BMI (IMT): ${bmi.toFixed(1)}`);
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan untuk melacak data warga" },
        { status: 401 },
      );
    }
    const nik = new URL(request.url).searchParams.get("nik")?.trim() ?? "";
    if (!/^\d{16}$/.test(nik)) {
      return NextResponse.json(
        { error: "Masukkan NIK yang terdiri dari 16 angka." },
        { status: 400 },
      );
    }

    const placeholders = schemaTables.map(() => "?").join(", ");
    const [columnRows] = await pool.query<any[]>(
      `SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME IN (${placeholders})`,
      [...schemaTables],
    );
    const columnsByTable = new Map<string, Set<string>>();
    for (const column of columnRows) {
      const current =
        columnsByTable.get(column.TABLE_NAME) ?? new Set<string>();
      current.add(String(column.COLUMN_NAME).toLowerCase());
      columnsByTable.set(column.TABLE_NAME, current);
    }

    const matchedRows = (
      await Promise.all(
        recordTables.map(async (table) => {
          if (!columnsByTable.get(table)?.has("nik")) return [];
          const [rows] = await pool.query<any[]>(
            `SELECT * FROM \`${table}\`
             WHERE BINARY TRIM(COALESCE(nik, '')) = ?
               ${columnsByTable.get(table)?.has("dipindahkan_ke") ? "AND dipindahkan_ke IS NULL" : ""}
             ORDER BY id DESC`,
            [nik],
          );
          return rows.map((row) => ({ table, row }));
        }),
      )
    ).flat();

    if (matchedRows.length === 0) {
      return NextResponse.json(
        { error: "NIK belum ditemukan di data PosBunda." },
        { status: 404 },
      );
    }

    const petugasIds = Array.from(
      new Set(
        matchedRows
          .map(({ row }) => Number(row.petugas_id))
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );
    const posByPetugas = new Map<string, string>();
    if (petugasIds.length > 0) {
      const [posRows] = await pool.query<any[]>(
        `SELECT id, pos_tugas FROM petugas_posyandu WHERE id IN (?)`,
        [petugasIds],
      );
      for (const row of posRows) {
        if (row.pos_tugas) {
          posByPetugas.set(String(row.id), String(row.pos_tugas));
        }
      }
    }

    const records: Array<{
      category: string;
      name: string;
      gender: string;
      location: string;
      recordedAt: string;
      status: string[];
    }> = [];
    const balitaRows = matchedRows.filter(({ table }) => table === "balita");

    for (const { table, row } of matchedRows) {
      const status: string[] = [];
      const gender = genderLabel(row);
      if (gender) status.push(`Jenis kelamin: ${gender}`);

      if (table === "ibu") {
        addStatus(status, "Status ibu", row.status);
        addStatus(status, "Berat badan", row.bb, " kg");
        addStatus(status, "Tinggi badan", row.tb, " cm");
        addBmi(status, row.bb, row.tb);
      } else if (table === "balita") {
        const [growthRows] = columnsByTable.get("pertumbuhan")?.has("balitaid")
          ? await pool.query<any[]>(
              `SELECT tanggal, berat, tinggi FROM pertumbuhan
               WHERE balitaId = ? ORDER BY tanggal DESC, id DESC LIMIT 1`,
              [row.id],
            )
          : [[]];
        const latestGrowth = growthRows[0];
        const birthDate = row.tglLahir ?? row.tgl_lahir;
        const growthStatus = latestGrowth
          ? await calculateStatusGiziBalita({
              tanggalLahir: birthDate,
              jenisKelamin: String(
                row.jenisKelamin ?? row.jenis_kelamin ?? "",
              ),
              tanggalUkur: latestGrowth.tanggal,
              tinggi: Number(latestGrowth.tinggi),
            })
          : "Belum Ada Data";
        status.push(`Status gizi: ${growthStatus}`);
        if (latestGrowth) {
          addStatus(status, "Berat terakhir", latestGrowth.berat, " kg");
          addStatus(status, "Tinggi terakhir", latestGrowth.tinggi, " cm");
          addBmi(status, latestGrowth.berat, latestGrowth.tinggi);
        }
      } else if (table === "users_mobile") {
        status.push("Terdaftar sebagai orang tua / warga");
      } else {
        addStatus(status, "TBC", row.tbc);
        addStatus(status, "Tekanan darah", row.tensi);
        addStatus(status, "Gula darah", row.gula_darah, " mg/dL");
        addStatus(status, "Kolesterol", row.kolesterol, " mg/dL");
        addStatus(status, "Asam urat", row.asam_urat, " mg/dL");
        addStatus(status, "Berat badan", row.bb, " kg");
        addStatus(status, "Tinggi badan", row.tb, " cm");
        addBmi(status, row.bb, row.tb);
      }

      records.push({
        category: tableLabels[table],
        name: String(row.nama ?? row.nama_lengkap ?? "Nama tidak tercatat"),
        gender,
        location:
          String(row.pos_tugas ?? "") ||
          posByPetugas.get(String(row.petugas_id ?? "")) ||
          String(row.alamat ?? ""),
        recordedAt: valueAsText(
          row.updated_at ?? row.created_at ?? row.tanggal ?? "",
        ),
        status,
      });
    }

    for (const { row } of balitaRows) {
      const balitaId = Number(row.id);
      const location =
        posByPetugas.get(String(row.petugas_id ?? "")) ||
        String(row.alamat ?? "");

      const growthColumns = columnsByTable.get("pertumbuhan");
      if (growthColumns?.has("balitaid")) {
        const [growthRows] = await pool.query<any[]>(
          `SELECT tanggal, berat, tinggi FROM pertumbuhan
           WHERE balitaId = ? ORDER BY tanggal DESC, id DESC LIMIT 1`,
          [balitaId],
        );
        const latest = growthRows[0];
        const growthStatus: string[] = [];
        if (latest) {
          addStatus(growthStatus, "Berat", latest.berat, " kg");
          addStatus(growthStatus, "Tinggi", latest.tinggi, " cm");
          addBmi(growthStatus, latest.berat, latest.tinggi);
        }
        records.push({
          category: "Data Pertumbuhan",
          name: String(row.nama ?? "Nama tidak tercatat"),
          gender: genderLabel(row),
          location,
          recordedAt: valueAsText(latest?.tanggal ?? ""),
          status: growthStatus.length
            ? growthStatus
            : ["Belum ada data pertumbuhan"],
        });
      }

      const immunizationColumns = columnsByTable.get("imunisasi");
      if (immunizationColumns?.has("balitaid")) {
        const [immunizationRows] = await pool.query<any[]>(
          `SELECT jenis, tanggal FROM imunisasi
           WHERE balitaId = ? ORDER BY tanggal DESC, id DESC LIMIT 10`,
          [balitaId],
        );
        records.push({
          category: "Data Imunisasi",
          name: String(row.nama ?? "Nama tidak tercatat"),
          gender: genderLabel(row),
          location,
          recordedAt: valueAsText(immunizationRows[0]?.tanggal ?? ""),
          status: immunizationRows.length
            ? immunizationRows.map(
                (immunization) =>
                  `${String(immunization.jenis)} (${valueAsText(immunization.tanggal)})`,
              )
            : ["Belum ada data imunisasi"],
        });
      }
    }

    return NextResponse.json({ records });
  } catch (error) {
    console.error("Gagal mencari data warga", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mencari data warga." },
      { status: 500 },
    );
  }
}
