export type JadwalKategori =
  | "balita"
  | "imunisasi"
  | "ibu"
  | "lansia"
  | "umum";

export type JadwalRutinIcon = JadwalKategori;

export const JADWAL_KATEGORI_OPTIONS: Array<{
  value: JadwalKategori;
  label: string;
}> = [
  { value: "balita", label: "Balita / Penimbangan" },
  { value: "imunisasi", label: "Imunisasi" },
  { value: "ibu", label: "Ibu Hamil & Menyusui" },
  { value: "lansia", label: "Lansia / Cek Kesehatan" },
  { value: "umum", label: "Kegiatan Umum" },
];

export function resolveJadwalKategori(
  kategori?: string | null,
  namaKegiatan?: string | null,
): JadwalKategori {
  const val = String(kategori ?? "").trim().toLowerCase();
  if (
    val === "balita" ||
    val === "imunisasi" ||
    val === "ibu" ||
    val === "lansia" ||
    val === "umum"
  ) {
    return val;
  }

  const text = String(namaKegiatan ?? "").toLowerCase();
  if (/imunisasi|vaksin|suntik/.test(text)) return "imunisasi";
  if (/hamil|menyusui|ibu|asi|bumil/.test(text)) return "ibu";
  if (/lansia|senam|lab|gula darah|kolesterol|asam urat/.test(text)) return "lansia";
  if (/balita|timbang|ukur|stunting|paud|tk/.test(text)) return "balita";
  return "umum";
}

export function getJadwalKategoriLabel(
  kategori?: string | null,
  namaKegiatan?: string | null,
): string {
  const resolved = resolveJadwalKategori(kategori, namaKegiatan);
  return (
    JADWAL_KATEGORI_OPTIONS.find((opt) => opt.value === resolved)?.label ??
    "Kegiatan Umum"
  );
}

export function formatRentangJam(
  jam?: string | null,
  jamSelesai?: string | null,
): string {
  const mulai = jam ? String(jam).slice(0, 5) : "";
  const selesai = jamSelesai ? String(jamSelesai).slice(0, 5) : "";
  if (mulai && selesai) return `${mulai} – ${selesai} WIB`;
  if (mulai) return `${mulai} WIB`;
  return "";
}
