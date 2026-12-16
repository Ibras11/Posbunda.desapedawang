"use client";

import { useEffect, useMemo, useState } from "react";
import type { SelectOption } from "@/components/Crud";
import { getSession } from "@/lib/auth";

type Petugas = {
  id: number;
  nama_lengkap?: string;
  pos_tugas?: string;
};

export function normalizePosKey(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("id");
}

export function usePosyanduData() {
  const [petugas, setPetugas] = useState<Petugas[]>([]);
  const [selectedPos, setSelectedPos] = useState("");
  const [petugasId, setPetugasId] = useState<number | null>(null);
  const [isKader, setIsKader] = useState(false);

  useEffect(() => {
    let active = true;
    let kader = false;
    let id: number | null = null;
    let user: Awaited<ReturnType<typeof getSession>> = null;

    async function loadSession() {
      try {
        user = await getSession();
        if (!active) return;
        const role = String(user?.role ?? "").toLowerCase();
        kader =
          role === "petugas_posyandu" ||
          role === "kader" ||
          Boolean(user?.pos_tugas);
        id = kader && user ? Number(user.id) || null : null;
        setIsKader(kader);
        setPetugasId(id);
        if (kader && user?.pos_tugas) setSelectedPos(user.pos_tugas);
      } catch (error) {
        console.error("Gagal memeriksa sesi pengguna", error);
      }
    }

    async function loadPetugas() {
      try {
        const response = await fetch("/api/petugas", { cache: "no-store" });
        if (!response.ok) throw new Error("Gagal memuat data petugas posyandu");
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Format data petugas posyandu tidak valid");
        if (!active) return;

        const list = data as Petugas[];
        setPetugas(list);
        if (kader) {
          const current = list.find((item) => Number(item.id) === id);
          const pos = current?.pos_tugas || user?.pos_tugas;
          if (pos) setSelectedPos(pos);
        }
      } catch (error) {
        console.error("Gagal memuat data POS", error);
      }
    }

    void loadSession().then(() => {
      if (active) void loadPetugas();
    });
    return () => {
      active = false;
    };
  }, []);

  const posOptions = useMemo(() => {
    const labels = new Map<string, string>();
    petugas.forEach((item) => {
      const label = String(item.pos_tugas ?? "").trim().replace(/\s+/g, " ");
      const key = normalizePosKey(label);
      if (key && !labels.has(key)) labels.set(key, label);
    });
    return Array.from(labels.values()).sort((a, b) =>
      a.localeCompare(b, "id", { numeric: true, sensitivity: "base" }),
    );
  }, [petugas]);

  const petugasPosMap = useMemo(
    () =>
      new Map(
        petugas
          .filter((item) => item.pos_tugas)
          .map((item) => [String(item.id), normalizePosKey(item.pos_tugas)]),
      ),
    [petugas],
  );

  const petugasOptions: SelectOption[] = useMemo(
    () =>
      petugas.map((item) => ({
        value: item.id,
        label: [item.pos_tugas, item.nama_lengkap].filter(Boolean).join(" - "),
      })),
    [petugas],
  );

  return {
    isKader,
    petugasId,
    petugasOptions,
    petugasPosMap,
    posOptions,
    selectedPos,
    setSelectedPos,
  };
}
