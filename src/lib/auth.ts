"use client";

import { SESSION_TTL_MS } from "@/lib/sessionConfig";


export type SessionUser = {
  id: number;
  username?: string;
  nama_lengkap?: string;
  nama?: string;
  role?: string;
  pos_tugas?: string;
};

export const SESSION_TTL = SESSION_TTL_MS;
let lastServerSessionRefresh = 0;


export async function login(username: string, password: string) {
  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim(), password }),
    });

    if (!res.ok) return false;

    const data = await res.json();
    return Boolean(data?.user);
  } catch {
    return false;
  }
}


export async function loginPetugas(username: string, password: string) {
  try {
    const res = await fetch("/api/login-petugas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim(), password }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({} as any));
      throw new Error(data?.error || "Login gagal");
    }

    const data = await res.json();
    if (!data?.user) throw new Error("Login gagal");
    return true;
  } catch (err: any) {
    throw err;  
  }
}


export function logout() {
  if (typeof window === "undefined") return;
  lastServerSessionRefresh = 0;
  void fetch("/api/auth/session", { method: "DELETE", keepalive: true }).catch(
    (error) => console.error("Gagal mengakhiri sesi server", error),
  );
}


export async function getSession(): Promise<SessionUser | null> {
  const response = await fetch("/api/auth/session", { cache: "no-store" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Gagal memeriksa sesi pengguna");
  const result = await response.json();
  return result?.user ?? null;
}


export function refreshSession() {
  const now = Date.now();
  if (typeof window === "undefined") return;
  if (now - lastServerSessionRefresh < 5 * 60 * 1000) return;
  lastServerSessionRefresh = now;
  void fetch("/api/auth/session", {
    method: "POST",
    cache: "no-store",
  }).then((response) => {
    if (response.status === 401) {
      logout();
      window.location.assign("/login");
    } else if (!response.ok) {
      console.error("Gagal memperbarui sesi server");
    }
  }).catch((error) => {
    console.error("Gagal memperbarui sesi server", error);
  });
}
