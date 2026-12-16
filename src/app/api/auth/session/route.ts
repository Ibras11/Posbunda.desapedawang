import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getServerSession,
  renewServerSession,
  revokeServerSession,
  setSessionCookie,
} from "@/lib/serverSession";
import pool from "@/lib/db";

async function loadSessionUser(userId: number, role: string) {
  const isPetugas = role === "petugas_posyandu";
  const table = isPetugas ? "petugas_posyandu" : "users";
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM \`${table}\` WHERE id = ? LIMIT 1`,
    [userId],
  );
  const user = rows[0];
  if (!user || (isPetugas && Number(user.status_aktif) === 0)) return null;
  return {
    id: Number(user.id),
    username: user.username,
    nama_lengkap: user.nama_lengkap,
    nama: user.nama,
    role,
    pos_tugas: user.pos_tugas,
  };
}

function unauthorized() {
  const response = NextResponse.json(
    { error: "Sesi tidak valid" },
    { status: 401 },
  );
  clearSessionCookie(response);
  return response;
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) {
      return unauthorized();
    }
    const user = await loadSessionUser(session.userId, session.role);
    if (!user) {
      await revokeServerSession(request);
      return unauthorized();
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Gagal memeriksa sesi", error);
    return NextResponse.json(
      { error: "Gagal memeriksa sesi" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request);
    if (!session) return unauthorized();
    const user = await loadSessionUser(session.userId, session.role);
    if (!user) {
      await revokeServerSession(request);
      return unauthorized();
    }

    const result = await renewServerSession(request);
    if (!result) return unauthorized();

    const response = NextResponse.json({ user });
    setSessionCookie(response, result.token);
    return response;
  } catch (error) {
    console.error("Gagal memperbarui sesi", error);
    return NextResponse.json(
      { error: "Gagal memperbarui sesi" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    await revokeServerSession(request);
    const response = NextResponse.json({ message: "Sesi berakhir" });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("Gagal mengakhiri sesi", error);
    return NextResponse.json(
      { error: "Gagal mengakhiri sesi" },
      { status: 500 },
    );
  }
}
