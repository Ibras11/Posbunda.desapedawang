"use client";

import { useState, type FormEvent } from "react";
import { Search, ShieldCheck } from "lucide-react";

type WargaRecord = {
  category: string;
  name: string;
  gender: string;
  location: string;
  recordedAt: string;
  status: string[];
};

export default function WargaLacakPage() {
  const [nik, setNik] = useState("");
  const [records, setRecords] = useState<WargaRecord[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function searchByNik(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRecords(null);
    setError("");

    if (!/^\d{16}$/.test(nik)) {
      setError("Masukkan NIK yang terdiri dari 16 angka.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/warga-lacak?nik=${encodeURIComponent(nik)}`,
        { cache: "no-store" },
      );
      const result = await response.json();

      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (!response.ok) {
        setError(result.error || "Data warga tidak ditemukan.");
        return;
      }
      if (!Array.isArray(result.records)) {
        setError("Respons data pelacakan tidak dikenali. Coba kembali.");
        return;
      }
      setRecords(result.records);
    } catch (requestError) {
      console.error("Gagal mencari data warga", requestError);
      setError("Tidak dapat menghubungi layanan pelacakan. Coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#104F17]/10 text-[#104F17] dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Lacak data warga berdasarkan NIK
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
              Pencarian internal admin dan petugas Posyandu. Hasil menampilkan
              jenis data yang tercatat, status kesehatan, dan lokasi Posyandu bila tersedia.
              Informasi ini merupakan catatan layanan, bukan diagnosis medis.
            </p>
          </div>
        </div>

        <form
          onSubmit={searchByNik}
          className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="warga-nik" className="sr-only">
            NIK warga
          </label>
          <input
            id="warga-nik"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={16}
            value={nik}
            onChange={(event) =>
              setNik(event.target.value.replace(/\D/g, "").slice(0, 16))
            }
            placeholder="Masukkan 16 angka NIK"
            className="input flex-1"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="btn-primary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60">
            <Search className="h-4 w-4" />
            {loading ? "Mencari..." : "Lacak NIK"}
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}
      </section>

      {records && (
        <section aria-live="polite" className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Ringkasan data kesehatan tercatat
          </h2>
          {records.map((record, index) => (
            <article
              key={`${record.category}-${index}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-400">
                    {record.category}
                  </p>
                  <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {record.name}
                  </h3>
                  {record.gender && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {record.gender}
                    </p>
                  )}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  <p>
                    {record.location
                      ? `POS / alamat: ${record.location}`
                      : "POS / alamat tidak tercatat"}
                  </p>
                  {record.recordedAt && <p>Tercatat: {record.recordedAt}</p>}
                </div>
              </div>

              <ul className="mt-4 flex flex-wrap gap-2">
                {record.status.map((status, statusIndex) => (
                  <li
                    key={`${status}-${statusIndex}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {status}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
