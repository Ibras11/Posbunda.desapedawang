import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { calculateStatusGiziBalita } from "@/lib/kmsStatus";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawNik = searchParams.get("nik") ?? "";

  if (!rawNik) {
    return NextResponse.json(
      { error: "Masukkan NIK anak yang terdaftar." },
      { status: 400 },
    );
  }

  if (!/^\d{16}$/.test(rawNik)) {
    return NextResponse.json(
      {
        error:
          "Pencarian KMS memerlukan NIK 16 angka yang sama persis dengan data terdaftar.",
      },
      { status: 400 },
    );
  }

  try {
    const [archiveColumns] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'balita'
         AND COLUMN_NAME = 'dipindahkan_ke'`,
    );
    const activeRecordCondition = archiveColumns.length
      ? "AND b.dipindahkan_ke IS NULL"
      : "";
    const [balitaRows] = await pool.query<any[]>(
      `SELECT b.id, b.jenisKelamin, b.jenis_kelamin, b.tglLahir
       FROM balita b
       WHERE b.nik IS NOT NULL AND b.nik <> '' AND BINARY b.nik = ?
         ${activeRecordCondition}
       LIMIT 1`,
      [rawNik],
    );

    if (!balitaRows || balitaRows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Data anak tidak ditemukan. Pastikan NIK anak dimasukkan secara lengkap dan sama persis dengan data yang terdaftar.",
        },
        { status: 404 },
      );
    }

    const balita = balitaRows[0];
    const birthDate = balita.tglLahir || "";
    const [latestRows] = await pool.query<any[]>(
      `SELECT tanggal, tinggi FROM pertumbuhan
       WHERE balitaId = ?
       ORDER BY tanggal DESC, id DESC
       LIMIT 1`,
      [balita.id],
    );

    let statusGizi: "Normal" | "Resiko" | "Stunting" | "Belum Ada Data" = "Belum Ada Data";
    const latest = latestRows[0];
    if (latest && Number(latest.tinggi) > 0 && birthDate) {
      statusGizi = await calculateStatusGiziBalita({
        tanggalLahir: birthDate,
        jenisKelamin:
          balita.jenisKelamin || balita.jenis_kelamin || "",
        tanggalUkur: latest.tanggal,
        tinggi: Number(latest.tinggi),
      });
    }

    return NextResponse.json({ statusGizi });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
