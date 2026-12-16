import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/serverSession";

export const dynamic = "force-dynamic";

async function ensurePreferencesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS posbunda_user_preferences (
      user_id BIGINT NOT NULL,
      role VARCHAR(40) NOT NULL,
      theme ENUM('light', 'dark') NOT NULL DEFAULT 'light',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, role)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan" },
        { status: 401 },
      );
    }

    await ensurePreferencesTable();
    const [rows] = await pool.query<any[]>(
      `SELECT theme FROM posbunda_user_preferences
       WHERE user_id = ? AND role = ? LIMIT 1`,
      [session.userId, session.role],
    );
    return NextResponse.json({ theme: rows[0]?.theme ?? "light" });
  } catch (error) {
    console.error("Gagal memuat preferensi pengguna", error);
    return NextResponse.json(
      { error: "Gagal memuat preferensi pengguna" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan" },
        { status: 401 },
      );
    }

    const body = await request.json();
    if (body?.theme !== "light" && body?.theme !== "dark") {
      return NextResponse.json(
        { error: "Tema harus light atau dark" },
        { status: 400 },
      );
    }

    await ensurePreferencesTable();
    await pool.query(
      `INSERT INTO posbunda_user_preferences (user_id, role, theme)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE theme = VALUES(theme)`,
      [session.userId, session.role, body.theme],
    );
    return NextResponse.json({ theme: body.theme });
  } catch (error) {
    console.error("Gagal menyimpan preferensi pengguna", error);
    return NextResponse.json(
      { error: "Gagal menyimpan preferensi pengguna" },
      { status: 500 },
    );
  }
}
