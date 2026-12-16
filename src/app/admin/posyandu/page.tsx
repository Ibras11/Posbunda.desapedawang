









"use client";
import { CalendarDays } from "lucide-react";
import Crud from "@/components/Crud";
import {
  JADWAL_KATEGORI_OPTIONS,
  getJadwalKategoriLabel,
} from "@/lib/jadwalRutin";

export default function Page() {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">
        <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <p>
          Jadwal kegiatan yang dikelola di halaman ini otomatis ditampilkan pada
          bagian <strong>Jadwal Kegiatan &amp; Kalender</strong> di Landing Page
          dan <strong>Jadwal Terdekat</strong> di Dashboard.
        </p>
      </div>

      <Crud
        storeKey="jadwal"
        title="Jadwal Posyandu"
        showIndex
        enableImport={false}
        enableExport={false}
        enablePrint={true}
        monthField="tanggal"
        searchKeys={["nama_kegiatan", "kategori", "lokasi", "keterangan"]}
        idField="id_jadwal"
        defaultValues={{ kategori: "umum" }}
        fields={[
          {
            name: "nama_kegiatan",
            label: "Nama Kegiatan",
            required: true,
            placeholder: "Contoh: Penimbangan & Pengukuran Balita",
          },
          {
            name: "kategori",
            label: "Kategori",
            type: "select",
            options: JADWAL_KATEGORI_OPTIONS,
            format: (val, row) => getJadwalKategoriLabel(val, row?.nama_kegiatan),
          },
          {
            name: "tanggal",
            label: "Tanggal",
            type: "date",
            required: true,
          },
          {
            name: "jam",
            label: "Jam",
            type: "time",
            format: (val) => (val ? `${String(val).slice(0, 5)} WIB` : "-"),
          },
          {
            name: "lokasi",
            label: "Lokasi",
            placeholder: "Contoh: Balai Desa Pedawang",
          },
          {
            name: "keterangan",
            label: "Keterangan",
            placeholder: "Deskripsi singkat pelayanan kegiatan",
          },
        ]}
      />
    </div>
  );
}
