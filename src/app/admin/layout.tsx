







"use client";

import AdminShell from "@/components/AdminShell";
import { usePathname } from "next/navigation";

const titles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/warga-lacak": "Warga (Lacak NIK)",
  "/admin/balita": "Data Balita (Prasekolah)",
  "/admin/tk": "Data TK / PAUD (Prasekolah)",
  "/admin/orang-tua": "Data Orang Tua Balita",
  "/admin/akun-pengguna": "Akun Pengguna",
  "/admin/artikel": "Artikel",
  "/admin/pengguna-admin": "Pengguna Admin",
  "/admin/ibu": "Data Ibu Hamil, Menyusui, dan Nifas",
  "/admin/ibu-hamil": "Data Ibu Hamil",
  "/admin/ibu-menyusui": "Data Ibu Menyusui",
  "/admin/imunisasi": "Imunisasi Balita",
  "/admin/pertumbuhan": "Pertumbuhan Balita",
  "/admin/posyandu": "Jadwal Posyandu",
  "/admin/dewasa": "Data Dewasa (> 18 Tahun)",
  "/admin/lansia": "Data Lansia (61 Tahun ke Atas)",
  "/admin/praremaja": "Data Praremaja (6–12 Tahun)",
  "/admin/remaja": "Data Remaja (13–17 Tahun)",
  "/admin/sekolah": "Data Sekolah",
  "/admin/petugas-posyandu": "Kader & Petugas Posyandu",
  "/admin/pengaturan-stunting": "Pengaturan Standar Stunting (WHO)",
  "/admin/laporan": "Laporan",
  "/admin/pengaturan": "Setting Halaman Depan",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const title = titles[pathname] ?? "PosBunda";

  return (
    <div className='flex flex-col min-h-screen'>
      <AdminShell title={title}>{children}</AdminShell>
      <footer className='bg-[#104F17] text-white text-center py-4 text-xs text-white/60'>
        © 2026 PosBunda – Desa Pedawang, Kecamatan Karanganyar. Hak Cipta Dilindungi.
        <div>
          <a
            href='https://portfolio-rioaprianto-my-id.vercel.app/'
            target='_blank'
            rel='noopener noreferrer'
            className='transition-colors hover:text-white'>
            Support by
          </a>
        </div>
      </footer>
    </div>
  );
}
