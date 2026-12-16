"use client";

import Link from "next/link";
import KmsOnlineForm from "@/components/KmsOnlineForm";

export default function KmsOnlinePage() {

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-400">
          Kembali ke beranda
        </Link>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">
            KMS Online Warga
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Ringkasan status gizi balita
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Masukkan NIK balita terdaftar untuk melihat kategori status gizi.
            Demi menjaga privasi, halaman ini hanya menampilkan ringkasan
            kategori, bukan identitas atau rincian pemeriksaan kesehatan.
          </p>
          <div className="mt-6">
            <KmsOnlineForm />
          </div>
        </section>
      </div>
    </main>
  );
}
