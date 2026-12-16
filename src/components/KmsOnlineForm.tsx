"use client";

import { useState, type FormEvent } from "react";

type KmsStatus = "Normal" | "Resiko" | "Stunting" | "Belum Ada Data";

export default function KmsOnlineForm() {
  const [nik, setNik] = useState("");
  const [status, setStatus] = useState<KmsStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function checkStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setError("");

    if (!/^\d{16}$/.test(nik)) {
      setError("Masukkan NIK yang terdiri dari 16 angka.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/kms-online?nik=${encodeURIComponent(nik)}`,
        { cache: "no-store" },
      );
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Data tidak ditemukan.");
      } else if (
        !["Normal", "Resiko", "Stunting", "Belum Ada Data"].includes(
          result.statusGizi,
        )
      ) {
        setError("Respons status KMS tidak dikenali. Coba kembali.");
      } else {
        setStatus(result.statusGizi);
      }
    } catch (requestError) {
      console.error("Gagal memeriksa ringkasan KMS", requestError);
      setError("Tidak dapat menghubungi layanan KMS. Coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  const statusClass =
    status === "Normal"
      ? "bg-emerald-100 text-emerald-800"
      : status === "Resiko"
        ? "bg-amber-100 text-amber-800"
        : status === "Stunting"
          ? "bg-red-100 text-red-800"
          : "bg-slate-100 text-slate-700";

  return (
    <>
      <form onSubmit={checkStatus} className="space-y-3">
        <label
          htmlFor="nik-balita"
          className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          NIK balita
        </label>
        <input
          id="nik-balita"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={16}
          value={nik}
          onChange={(event) =>
            setNik(event.target.value.replace(/\D/g, "").slice(0, 16))
          }
          placeholder="Masukkan 16 angka NIK"
          className="input"
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? "Memeriksa..." : "Cek Status"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      {status && (
        <div
          aria-live="polite"
          className="mt-6 rounded-xl border border-slate-200 p-5 dark:border-slate-700">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Kategori status gizi
          </p>
          <p
            className={`mt-2 inline-flex rounded-full px-4 py-2 text-sm font-bold ${statusClass}`}>
            {status === "Resiko" ? "Risiko Stunting" : status}
          </p>
          <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Hasil ini merupakan ringkasan skrining, bukan diagnosis medis.
            Untuk pemeriksaan atau tindak lanjut, silakan hubungi Posyandu atau
            tenaga kesehatan.
          </p>
        </div>
      )}
    </>
  );
}
