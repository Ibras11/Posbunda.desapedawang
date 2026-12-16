import { NextResponse } from "next/server";
import { randomBytes, scrypt as _scrypt } from "crypto";
import { promisify } from "util";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/serverSession";











export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const scrypt = promisify(_scrypt);


const ALLOWED_COLUMNS = [
  "nama_lengkap",
  "username",
  "nik",
  "profesi",
  "jabatan",
  "no_hp",
  "password",
  "pos_tugas",
  "foto_profil",
  "status_aktif",
] as const;


const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

let tableEnsured = false;


async function ensureTable() {
  if (tableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS petugas_posyandu (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama_lengkap VARCHAR(150) NOT NULL,
      username VARCHAR(100) NULL,
      nik VARCHAR(30) NULL,
      profesi VARCHAR(50) NULL DEFAULT 'Kader Posyandu',
      jabatan VARCHAR(100) NULL,
      no_hp VARCHAR(30) NULL,
      password VARCHAR(255) NULL,
      pos_tugas VARCHAR(100) NULL,
      foto_profil VARCHAR(255) NULL,
      status_aktif TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'petugas_posyandu'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("username")) {
      await pool.query(`ALTER TABLE petugas_posyandu ADD COLUMN username VARCHAR(100) NULL AFTER nama_lengkap`);
    }
    if (!existing.has("nik")) {
      await pool.query(`ALTER TABLE petugas_posyandu ADD COLUMN nik VARCHAR(30) NULL`);
    }
    if (!existing.has("jabatan")) {
      await pool.query(`ALTER TABLE petugas_posyandu ADD COLUMN jabatan VARCHAR(100) NULL`);
    }
  } catch {}
  tableEnsured = true;
}


async function hashPassword(plain: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(plain, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}


async function saveImage(dataUrl: string): Promise<string> {
  const match = /^data:(image\/\w+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error("Format gambar tidak valid");

  const ext = match[1].split("/")[1] === "png" ? "png" : "jpg";
  const buffer = Buffer.from(match[2], "base64");

  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `petugas-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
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




export async function GET(request: Request) {
  try {
    await ensureTable();
    const session = await getServerSession(request);
    const [rows] = await pool.query<any[]>(
      session && session.role !== "petugas_posyandu"
        ? `SELECT id, nama_lengkap, username, nik, profesi, jabatan, no_hp, pos_tugas, foto_profil, status_aktif, created_at, updated_at
           FROM petugas_posyandu ORDER BY pos_tugas ASC, id ASC`
        : `SELECT id, nama_lengkap, profesi, jabatan, no_hp, pos_tugas, foto_profil, status_aktif, created_at, updated_at
           FROM petugas_posyandu ORDER BY pos_tugas ASC, id ASC`,
    );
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
        { error: "Login diperlukan untuk mengubah data petugas" },
        { status: 401 },
      );
    }
    if (session.role === "petugas_posyandu") {
      return NextResponse.json(
        { error: "Hanya admin yang dapat mengubah data petugas" },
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

    
    if (fields.username !== undefined) {
      fields.username = String(fields.username ?? "").trim();
    }
    if (!id && (!fields.username || fields.username === "") && fields.pos_tugas) {
      fields.username = String(fields.pos_tugas).trim().toLowerCase();
    }

    
    if (fields.password !== undefined) {
      if (typeof fields.password === "string" && fields.password.trim() !== "") {
        fields.password = await hashPassword(fields.password);
      } else {
        delete fields.password;
      }
    }

    
    if (fields.status_aktif !== undefined) {
      fields.status_aktif = Number(fields.status_aktif) ? 1 : 0;
    }

    
    
    
    
    if (fields.foto_profil !== undefined) {
      const val = fields.foto_profil;
      if (typeof val === "string" && val.startsWith("data:")) {
        const [oldRows] = id
          ? await pool.query<any[]>(
              "SELECT foto_profil FROM petugas_posyandu WHERE id = ?",
              [id],
            )
          : [[]];
        const oldFoto = oldRows?.[0]?.foto_profil;
        const rel = await saveImage(val);
        await deleteImage(oldFoto);
        fields.foto_profil = rel;
      } else if (val === "" || val === null) {
        const [oldRows] = id
          ? await pool.query<any[]>(
              "SELECT foto_profil FROM petugas_posyandu WHERE id = ?",
              [id],
            )
          : [[]];
        await deleteImage(oldRows?.[0]?.foto_profil);
        fields.foto_profil = null;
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
      await pool.query(
        `UPDATE petugas_posyandu SET ${setClause} WHERE id = ?`,
        [...values, id],
      );
      return NextResponse.json({ message: "Data berhasil diperbarui" });
    }

    const columns = keys.join(", ");
    const placeholders = keys.map(() => "?").join(", ");
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO petugas_posyandu (${columns}) VALUES (${placeholders})`,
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
        { error: "Login diperlukan untuk menghapus data petugas" },
        { status: 401 },
      );
    }
    if (session.role === "petugas_posyandu") {
      return NextResponse.json(
        { error: "Hanya admin yang dapat menghapus data petugas" },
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
        "SELECT foto_profil FROM petugas_posyandu WHERE foto_profil IS NOT NULL",
      );
      for (const r of rows) {
        await deleteImage(r?.foto_profil);
      }
      const [result] = await pool.query<ResultSetHeader>(`DELETE FROM petugas_posyandu`);
      return NextResponse.json({
        message: "Semua data petugas berhasil dihapus",
        deleted: result.affectedRows,
      });
    }

    const [rows] = await pool.query<any[]>(
      "SELECT foto_profil FROM petugas_posyandu WHERE id = ?",
      [id],
    );
    await deleteImage(rows?.[0]?.foto_profil);

    await pool.query(`DELETE FROM petugas_posyandu WHERE id = ?`, [id]);
    return NextResponse.json({ message: "Data berhasil dihapus" });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
