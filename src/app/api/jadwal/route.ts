import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/serverSession";

const ALLOWED_FIELDS = new Set([
  "nama_kegiatan",
  "kategori",
  "tanggal",
  "jam",
  "jam_selesai",
  "lokasi",
  "keterangan",
]);

async function ensureJadwal() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS jadwal (
      id_jadwal INT AUTO_INCREMENT PRIMARY KEY,
      nama_kegiatan VARCHAR(150) NOT NULL,
      kategori VARCHAR(30) NULL DEFAULT 'umum',
      tanggal DATE NOT NULL,
      jam TIME NULL,
      jam_selesai TIME NULL,
      lokasi VARCHAR(150) NULL,
      keterangan TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'jadwal'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("kategori")) {
      await pool.query(
        `ALTER TABLE jadwal ADD COLUMN kategori VARCHAR(30) NULL DEFAULT 'umum' AFTER nama_kegiatan`,
      );
    }
    if (!existing.has("jam_selesai")) {
      await pool.query(
        `ALTER TABLE jadwal ADD COLUMN jam_selesai TIME NULL AFTER jam`,
      );
    }
    if (!existing.has("keterangan")) {
      await pool.query(
        `ALTER TABLE jadwal ADD COLUMN keterangan TEXT NULL AFTER lokasi`,
      );
    }
  } catch {
    
  }
}

export async function GET() {
  try {
    await ensureJadwal();
    const [rows] = await pool.query(
      `SELECT id_jadwal, nama_kegiatan, kategori, tanggal, jam, jam_selesai, lokasi, keterangan, created_at, updated_at
       FROM jadwal
       ORDER BY tanggal DESC, jam ASC, id_jadwal DESC`,
    );
    return NextResponse.json(rows);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!(await getServerSession(request))) {
      return NextResponse.json(
        { error: "Login diperlukan untuk mengubah jadwal" },
        { status: 401 },
      );
    }

    await ensureJadwal();
    const body = await request.json();
    const { id, id_jadwal, ...rawFields } = body ?? {};
    const targetId = id ?? id_jadwal;

    const fields: Record<string, any> = {};
    for (const [key, value] of Object.entries(rawFields)) {
      if (ALLOWED_FIELDS.has(key)) {
        fields[key] = value === "" ? null : value;
      }
    }

    if (!fields.kategori) {
      fields.kategori = "umum";
    }

    const keys = Object.keys(fields);
    const values = Object.values(fields);

    if (keys.length === 0) {
      return NextResponse.json({ error: "Data tidak boleh kosong" }, { status: 400 });
    }

    if (targetId !== undefined && targetId !== null && targetId !== "") {
      const setClause = keys.map((key) => `${key} = ?`).join(", ");
      const query = `UPDATE jadwal SET ${setClause} WHERE id_jadwal = ?`;
      await pool.query(query, [...values, targetId]);
      return NextResponse.json({ message: "Data berhasil diperbarui" });
    }

    const columns = keys.join(", ");
    const placeholders = keys.map(() => "?").join(", ");
    const query = `INSERT INTO jadwal (${columns}) VALUES (${placeholders})`;
    const [result] = await pool.query<ResultSetHeader>(query, values);
    return NextResponse.json({ message: "Data berhasil ditambahkan", id: result.insertId });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await getServerSession(request))) {
      return NextResponse.json(
        { error: "Login diperlukan untuk menghapus jadwal" },
        { status: 401 },
      );
    }

    await ensureJadwal();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const deleteAll = searchParams.get("all") === "true";

    if (!id && !deleteAll) {
      return NextResponse.json({ error: "ID dibutuhkan" }, { status: 400 });
    }

    if (deleteAll) {
      const [result] = await pool.query<ResultSetHeader>("DELETE FROM jadwal");
      return NextResponse.json({
        message: "Semua data jadwal berhasil dihapus",
        deleted: result.affectedRows,
      });
    }

    await pool.query("DELETE FROM jadwal WHERE id_jadwal = ?", [id]);
    return NextResponse.json({ message: "Data berhasil dihapus" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
