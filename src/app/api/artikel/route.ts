import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/serverSession";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");


const ALLOWED_COLUMNS = [
  "judul_artikel",
  "jenis_artikel",
  "isi_artikel",
  "keterangan_artikel",
  "gambar_artikel",
  "petugas_id",
  "penginput",
] as const;


async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS artikel (
      id INT AUTO_INCREMENT PRIMARY KEY,
      judul_artikel VARCHAR(200) NOT NULL,
      jenis_artikel VARCHAR(50),
      isi_artikel TEXT,
      keterangan_artikel VARCHAR(255),
      gambar_artikel VARCHAR(255),
      petugas_id INT,
      penginput VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await addPenginputColumn();
}



async function addPenginputColumn() {
  const [cols] = await pool.query<any[]>(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'artikel'`,
  );
  const existing = new Set(cols.map((c) => c.COLUMN_NAME));
  if (!existing.has("penginput")) {
    await pool.query(
      `ALTER TABLE artikel ADD COLUMN penginput VARCHAR(100) AFTER petugas_id`,
    );
  }
}



async function saveImage(dataUrl: string): Promise<string> {
  const match = /^data:(image\/\w+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error("Format gambar tidak valid");

  const ext = match[1].split("/")[1] === "png" ? "png" : "jpg";
  const buffer = Buffer.from(match[2], "base64");

  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `artikel-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}


async function deleteImage(relPath?: string) {
  if (!relPath || !relPath.startsWith("/uploads/")) return;
  try {
    await unlink(path.join(process.cwd(), "public", relPath));
  } catch {
    
  }
}

export async function GET() {
  try {
    await ensureTable();
    const [rows] = await pool.query<any[]>(
      `SELECT a.*, p.nama_lengkap AS nama_petugas
       FROM artikel a
       LEFT JOIN petugas_posyandu p ON a.petugas_id = p.id
       ORDER BY a.id DESC`,
    );
    
    
    for (const r of rows) {
      r.nama_penginput =
        r.nama_petugas || r.penginput || "Petugas Posyandu";
    }
    return NextResponse.json(rows);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan untuk mengubah artikel" },
        { status: 401 },
      );
    }
    if (session.role === "petugas_posyandu") {
      return NextResponse.json(
        { error: "Hanya admin yang dapat mengubah artikel" },
        { status: 403 },
      );
    }

    await ensureTable();
    const body = (await request.json()) ?? {};
    const { id, ...incoming } = body;

    
    const fields: Record<string, any> = {};
    for (const key of Object.keys(incoming)) {
      if ((ALLOWED_COLUMNS as readonly string[]).includes(key)) {
        fields[key] = incoming[key];
      }
    }

    
    if (fields.petugas_id !== undefined) {
      const pid = Number(fields.petugas_id);
      fields.petugas_id = isNaN(pid) ? null : pid;
    }

    
    
    
    
    if (fields.gambar_artikel !== undefined) {
      const val = fields.gambar_artikel;
      if (typeof val === "string" && val.startsWith("data:")) {
        const [oldRows] = id
          ? await pool.query<any[]>("SELECT gambar_artikel FROM artikel WHERE id = ?", [id])
          : [[]];
        const oldFoto = oldRows?.[0]?.gambar_artikel;
        const rel = await saveImage(val);
        await deleteImage(oldFoto);
        fields.gambar_artikel = rel;
      } else if (val === "" || val === null) {
        const [oldRows] = id
          ? await pool.query<any[]>("SELECT gambar_artikel FROM artikel WHERE id = ?", [id])
          : [[]];
        await deleteImage(oldRows?.[0]?.gambar_artikel);
        fields.gambar_artikel = null;
      }
    }

    const keys = Object.keys(fields);
    if (keys.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data yang dikirim" },
        { status: 400 },
      );
    }

    const values = Object.values(fields);

    if (id !== undefined && id !== null && id !== "") {
      const setClause = keys.map((key) => `${key} = ?`).join(", ");
      await pool.query(`UPDATE artikel SET ${setClause} WHERE id = ?`, [...values, id]);
      return NextResponse.json({ message: "Data berhasil diperbarui" });
    }

    const columns = keys.join(", ");
    const placeholders = keys.map(() => "?").join(", ");
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO artikel (${columns}) VALUES (${placeholders})`,
      values,
    );
    return NextResponse.json({
      message: "Data berhasil ditambahkan",
      id: result.insertId,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan untuk menghapus artikel" },
        { status: 401 },
      );
    }
    if (session.role === "petugas_posyandu") {
      return NextResponse.json(
        { error: "Hanya admin yang dapat menghapus artikel" },
        { status: 403 },
      );
    }

    await ensureTable();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const deleteAll = searchParams.get("all") === "true";

    if (!id && !deleteAll) {
      return NextResponse.json({ error: "ID dibutuhkan" }, { status: 400 });
    }

    if (deleteAll) {
      const [rows] = await pool.query<any[]>(
        "SELECT gambar_artikel FROM artikel WHERE gambar_artikel IS NOT NULL",
      );
      for (const r of rows) {
        await deleteImage(r?.gambar_artikel);
      }
      const [result] = await pool.query<ResultSetHeader>(`DELETE FROM artikel`);
      return NextResponse.json({
        message: "Semua data artikel berhasil dihapus",
        deleted: result.affectedRows,
      });
    }

    const [rows] = await pool.query<any[]>(
      "SELECT gambar_artikel FROM artikel WHERE id = ?",
      [id],
    );
    await deleteImage(rows?.[0]?.gambar_artikel);

    await pool.query(`DELETE FROM artikel WHERE id = ?`, [id]);
    return NextResponse.json({ message: "Data berhasil dihapus" });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
