







"use client";
import { useEffect, useState } from "react";
import { Printer, FileSpreadsheet } from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "react-hot-toast";
import {
  exportToExcel,
  printTableDocument,
  type ExportColumn,
} from "@/lib/exportPrint";
import {
  formatRentangJam,
  getJadwalKategoriLabel,
} from "@/lib/jadwalRutin";

type ReportCategory =
  | "balita"
  | "tk_paud"
  | "remaja"
  | "dewasa"
  | "lansia"
  | "ibu_hamil"
  | "ibu_menyusui"
  | "ibu"
  | "users_mobile"
  | "pertumbuhan"
  | "imunisasi"
  | "riwayat_pelayanan"
  | "jadwal"
  | "petugas";

type PrintableCategory =
  | "balita"
  | "ibu"
  | "ibu_hamil"
  | "ibu_menyusui"
  | "pertumbuhan"
  | "imunisasi"
  | "lansia"
  | "remaja";

type CategoryDataset = {
  title: string;
  filename: string;
  columns: ExportColumn[];
  rows: any[];
};

const CATEGORY_CARDS: Array<{
  key: ReportCategory;
  label: string;
  desc: string;
  color: string;
}> = [
  { key: "balita", label: "Data Balita", desc: "Daftar balita Pos 1–8 beserta status gizi", color: "bg-brand-600 hover:bg-brand-700" },
  { key: "tk_paud", label: "Data TK / PAUD", desc: "Daftar anak prasekolah TK / PAUD", color: "bg-teal-600 hover:bg-teal-700" },
  { key: "remaja", label: "Data Remaja", desc: "Data remaja & pemeriksaan anak sekolah", color: "bg-violet-600 hover:bg-violet-700" },
  { key: "dewasa", label: "Data Dewasa", desc: "Data usia dewasa & hasil skrining", color: "bg-sky-600 hover:bg-sky-700" },
  { key: "lansia", label: "Data Lansia", desc: "Data lansia, BB, TB, LP, tensi & cek lab", color: "bg-indigo-600 hover:bg-indigo-700" },
  { key: "ibu_hamil", label: "Data Ibu Hamil", desc: "Daftar ibu hamil Desa Pedawang", color: "bg-pink-600 hover:bg-pink-700" },
  { key: "ibu_menyusui", label: "Data Ibu Menyusui", desc: "Daftar ibu menyusui Desa Pedawang", color: "bg-rose-600 hover:bg-rose-700" },
  { key: "pertumbuhan", label: "Pertumbuhan Balita", desc: "Riwayat BB, TB, LK & LILA balita", color: "bg-amber-600 hover:bg-amber-700" },
  { key: "imunisasi", label: "Catatan Imunisasi", desc: "Riwayat pemberian vaksin balita", color: "bg-emerald-600 hover:bg-emerald-700" },
  { key: "users_mobile", label: "Data Orang Tua", desc: "Daftar orang tua / wali balita", color: "bg-slate-600 hover:bg-slate-700" },
  { key: "riwayat_pelayanan", label: "Riwayat Pelayanan", desc: "Catatan kegiatan pelayanan posyandu", color: "bg-orange-600 hover:bg-orange-700" },
  { key: "jadwal", label: "Jadwal Posyandu", desc: "Agenda & jadwal kegiatan posyandu", color: "bg-lime-700 hover:bg-lime-800" },
];

type ReportStats = {
  balita: number;
  dewasa: number;
  lansia: number;
  remaja: number;
  ibu: number;
  petugas: number;
  rataBerat: string;
  rataTinggi: string;
};

const ReportInitialState: ReportStats = {
  balita: 0,
  dewasa: 0,
  lansia: 0,
  remaja: 0,
  ibu: 0,
  petugas: 0,
  rataBerat: "0",
  rataTinggi: "0",
};

const getMonthKey = (val: any): string | null => {
  if (!val) return null;
  const d = new Date(val);
  if (isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const getMonthName = (val: any): string => {
  const d = new Date(val);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { month: "long" });
};

const formatDate = (val: any) =>
  val
    ? new Date(val).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";

const formatJK = (val: any) => {
  if (!val) return "-";
  return /^(f|p|perempuan|female|wanita)$/i.test(String(val))
    ? "Perempuan"
    : "Laki-laki";
};

const computeBalitaStunting = (
  balitaData: any[],
  pertumbuhanData: any[],
  standarData: any[],
  petugasData: any[],
) => {
  const petugasMap: Record<string, string> = {};
  petugasData.forEach((p: any) => {
    petugasMap[String(p.id)] = p.pos_tugas || p.nama_lengkap || String(p.id);
  });

  const latestPerBalita: Record<number, any> = {};
  pertumbuhanData.forEach((p: any) => {
    const id = Number(p.balitaId);
    const t = new Date(p.tanggal).getTime();
    const cur = latestPerBalita[id];
    if (!cur || t > new Date(cur.tanggal).getTime()) latestPerBalita[id] = p;
  });

  const stdMapBoy: Record<number, number> = {};
  const stdMapGirl: Record<number, number> = {};
  standarData.forEach((s: any) => {
    const jk = (s.jenis_kelamin || "").toUpperCase();
    const umur = Number(s.usia_bulan_mulai);
    const sdM2 = Number(s.nilai_sd_m2);
    if (isNaN(umur) || isNaN(sdM2)) return;
    if (jk === "L") stdMapBoy[umur] = sdM2;
    else if (jk === "P") stdMapGirl[umur] = sdM2;
  });
  const allAges = Array.from(
    new Set([...Object.keys(stdMapBoy).map(Number), ...Object.keys(stdMapGirl).map(Number)]),
  ).sort((a, b) => a - b);

  const RISK_MARGIN = 3.4;
  const statusLabels: Record<string, string> = {
    normal: "Normal",
    resiko: "Resiko",
    stunting: "Stunting",
  };
  const getWhoThreshold = (map: Record<number, number>, ageMonths: number): number => {
    if (Object.keys(map).length === 0) return 0;
    let threshold = map[0] ?? 0;
    for (const m of allAges) {
      if (ageMonths >= m) threshold = map[m] ?? threshold;
      else break;
    }
    return threshold;
  };
  const ageInMonths = (birth: string, measure: string): number => {
    if (!birth || !measure) return 0;
    const d1 = new Date(birth);
    const d2 = new Date(measure);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
    let months = (d2.getFullYear() - d1.getFullYear()) * 12 + (d2.getMonth() - d1.getMonth());
    if (d2.getDate() < d1.getDate()) months -= 1;
    return months < 0 ? 0 : months;
  };

  return balitaData.map((x) => {
    const birth = x.tglLahir || x.tgl_lahir;
    const isGirl = /^(f|p|perempuan|female|wanita)$/i.test(x.jenisKelamin || x.jenis_kelamin || "");
    const p = latestPerBalita[Number(x.id)];
    let statusLabel = "Belum Data";
    if (p && Number(p.tinggi) && birth) {
      const age = ageInMonths(birth, p.tanggal);
      const threshold = getWhoThreshold(isGirl ? stdMapGirl : stdMapBoy, age);
      const tinggi = Number(p.tinggi);
      let status: "normal" | "resiko" | "stunting";
      if (tinggi < threshold) status = "stunting";
      else if (tinggi < threshold + RISK_MARGIN) status = "resiko";
      else status = "normal";
      statusLabel = statusLabels[status];
    }
    return {
      ...x,
      statusLabel,
      petugas: petugasMap[String(x.petugas_id)] ?? "-",
    };
  });
};

export default function Page() {
  const [d, setD] = useState<ReportStats>(ReportInitialState);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [stuntingList, setStuntingList] = useState<any[]>([]);
  const [selectedStuntingId, setSelectedStuntingId] = useState<number | null>(null);
  const [pertumbuhanMonth, setPertumbuhanMonth] = useState("");
  const [pertumbuhanList, setPertumbuhanList] = useState<any[]>([]);
  const [imunisasiList, setImunisasiList] = useState<any[]>([]);

  const formatRentangJam = (jam: string, jam_selesai: string) =>
    jam && jam_selesai
      ? `${jam} - ${jam_selesai}`
      : jam
      ? jam
      : "-";

  useEffect(() => {
    async function loadAll() {
      try {
        setLoading(true);
        const [
          resBalita,
          resDewasa,
          resLansia,
          resRemaja,
          resIbu,
          resPetugas,
          resPertumbuhan,
          resStandar,
          resImunisasi,
        ] = await Promise.all([
          fetch("/api/balita", { cache: "no-store" }),
          fetch("/api/dewasa", { cache: "no-store" }),
          fetch("/api/lansia", { cache: "no-store" }),
          fetch("/api/remaja", { cache: "no-store" }),
          fetch("/api/ibu", { cache: "no-store" }),
          fetch("/api/petugas", { cache: "no-store" }),
          fetch("/api/pertumbuhan", { cache: "no-store" }),
          fetch("/api/pengaturan_stunting", { cache: "no-store" }),
          fetch("/api/imunisasi", { cache: "no-store" }),
        ]);

        const dataBalita = resBalita.ok ? await resBalita.json() : [];
        const dataDewasa = resDewasa.ok ? await resDewasa.json() : [];
        const dataLansia = resLansia.ok ? await resLansia.json() : [];
        const dataRemaja = resRemaja.ok ? await resRemaja.json() : [];
        const dataIbu = resIbu.ok ? await resIbu.json() : [];
        const dataPetugas = resPetugas.ok ? await resPetugas.json() : [];
        const dataPertumbuhan = resPertumbuhan.ok ? await resPertumbuhan.json() : [];
        const dataStandar = resStandar.ok ? await resStandar.json() : [];
        const dataImunisasi = resImunisasi.ok ? await resImunisasi.json() : [];

        setD({
          balita: Array.isArray(dataBalita) ? dataBalita.length : 0,
          dewasa: Array.isArray(dataDewasa) ? dataDewasa.length : 0,
          lansia: Array.isArray(dataLansia) ? dataLansia.length : 0,
          remaja: Array.isArray(dataRemaja) ? dataRemaja.length : 0,
          ibu: Array.isArray(dataIbu) ? dataIbu.length : 0,
          petugas: Array.isArray(dataPetugas) ? dataPetugas.length : 0,
          rataBerat: dataPertumbuhan.length ? (dataPertumbuhan.reduce((s: number, x: any) => s + Number(x.berat), 0) / dataPertumbuhan.length).toFixed(2) : "0",
          rataTinggi: dataPertumbuhan.length ? (dataPertumbuhan.reduce((s: number, x: any) => s + Number(x.tinggi), 0) / dataPertumbuhan.length).toFixed(2) : "0",
        });

        const computed = computeBalitaStunting(
          Array.isArray(dataBalita) ? dataBalita : [],
          Array.isArray(dataPertumbuhan) ? dataPertumbuhan : [],
          Array.isArray(dataStandar) ? dataStandar : [],
          Array.isArray(dataPetugas) ? dataPetugas : [],
        );
        setStuntingList(computed.filter((x: any) => x.statusLabel === "Stunting"));
        setImunisasiList(Array.isArray(dataImunisasi) ? dataImunisasi : []);
      } catch (err) {
        console.error("Gagal memuat ringkasan laporan:", err);
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, []);

  const pertumbuhanMonthOptions: Array<{ value: string; label: string }> = [];
  const seenPertumbuhanMonths = new Set<string>();
  [...pertumbuhanList]
    .sort(
      (a, b) =>
        new Date(a.tanggal ?? 0).getTime() - new Date(b.tanggal ?? 0).getTime(),
    )
    .forEach((r) => {
      const key = getMonthKey(r.tanggal);
      if (key && !seenPertumbuhanMonths.has(key)) {
        seenPertumbuhanMonths.add(key);
        pertumbuhanMonthOptions.push({
          value: key,
          label: getMonthName(r.tanggal),
        });
      }
    });

  const handlePrint = async (category: PrintableCategory) => {
    try {
      setBusyKey(`${category}-print`);
      const endpoint =
        category === "ibu_hamil" || category === "ibu_menyusui"
          ? "/api/ibu"
          : `/api/${category}`;
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil data cetak");
      const data = await res.json();

      let title = "";
      let headers: string[] = [];
      let rows: any[][] = [];

      if (category === "balita") {
        title = "LAPORAN DATA BALITA POSYANDU";
        headers = [
          "No",
          "Nama Balita",
          "NIK",
          "JK",
          "Tgl Lahir",
          "Nama Orang Tua",
          "Petugas Pos Tugas",
          "Alamat",
          "Status",
        ];

        const computed = computeBalitaStunting(
          Array.isArray(data) ? data : [],
          [], 
          [], 
          [], 
        );
        rows = computed.map((x: any, i: number) => [
          i + 1,
          x.nama,
          x.nik,
          formatJK(x.jenisKelamin),
          x.tglLahir
            ? new Date(x.tglLahir).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "-",
          x.nama_orang_tua ?? x.namaIbu ?? "-",
          x.petugas,
          x.alamat,
          x.statusLabel,
        ]);
      } else if (category === "ibu_hamil") {
        title = "LAPORAN DATA IBU HAMIL DESA PEDAWANG";
        headers = ["No", "Nama Ibu", "NIK", "Usia", "Status", "HPHT", "No HP"];
        rows = (Array.isArray(data) ? data : [])
          .filter((r: any) => String(r.status || "").toLowerCase() === "hamil")
          .map((x: any, i: number) => [
            i + 1,
            x.nama,
            x.nik,
            `${x.usia} Thn`,
            x.status,
            x.hpht
              ? new Date(x.hpht).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "-",
            x.noHp,
          ]);
      } else if (category === "ibu_menyusui") {
        title = "LAPORAN DATA IBU MENYUSUI DESA PEDAWANG";
        headers = ["No", "Nama Ibu", "NIK", "Usia", "Status", "HPHT", "No HP"];
        rows = (Array.isArray(data) ? data : [])
          .filter((r: any) => String(r.status || "").toLowerCase() === "menyusui")
          .map((x: any, i: number) => [
            i + 1,
            x.nama,
            x.nik,
            `${x.usia} Thn`,
            x.status,
            x.hpht
              ? new Date(x.hpht).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "-",
            x.noHp,
          ]);
      } else if (category === "ibu") {
        title = "LAPORAN DATA IBU HAMIL & MENYUSUI";
        headers = ["No", "Nama Ibu", "NIK", "Usia", "Status", "HPHT", "No HP"];
        rows = data.map((x: any, i: number) => [
          i + 1,
          x.nama,
          x.nik,
          `${x.usia} Thn`,
          x.status,
          x.hpht
            ? new Date(x.hpht).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "-",
          x.noHp,
        ]);
      } else if (category === "pertumbuhan") {
        const filteredData = pertumbuhanMonth
          ? data.filter((x: any) => getMonthKey(x.tanggal) === pertumbuhanMonth)
          : data;
        title = "LAPORAN RIWAYAT PERTUMBUHAN BALITA";
        headers = [
          "No",
          "Nama Balita",
          "Tanggal Periksa",
          "BB (kg)",
          "TB (cm)",
          "LK (cm)",
          "LiLa (cm)",
        ];
        rows = filteredData.map((x: any, i: number) => [
          i + 1,
          x.namaBalita,
          x.tanggal
            ? new Date(x.tanggal).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "-",
          `${x.berat} kg`,
          `${x.tinggi} cm`,
          `${x.lingkarKepala} cm`,
          `${x.lila} cm`,
        ]);
      } else if (category === "imunisasi") {
        title = "LAPORAN CATATAN IMUNISASI BALITA";
        headers = ["No", "Nama Balita", "Jenis Vaksin", "Tanggal", "Petugas"];
        rows = data.map((x: any, i: number) => [
          i + 1,
          x.namaBalita,
          x.jenis,
          x.tanggal
            ? new Date(x.tanggal).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "-",
          x.petugas,
        ]);
      } else if (category === "lansia") {
        title = "LAPORAN DATA LANSIA POSYANDU";
        headers = ["No", "Nama", "Usia", "BB (kg)", "TB (cm)", "LP", "Tensi", "Gula Darah", "Asam Urat", "Kolesterol"];
        rows = data.map((x: any, i: number) => [
          i + 1,
          x.nama,
          x.usia,
          x.bb,
          x.tb,
          x.lp,
          x.tensi,
          x.gula_darah,
          x.asam_urat,
          x.kolesterol,
        ]);
      } else if (category === "remaja") {
        title = "LAPORAN DATA REMAJA POSYANDU";
        headers = ["No", "Nama", "TB (cm)", "BB (kg)", "Tensi", "LP", "LLA"];
        rows = data.map((x: any, i: number) => [
          i + 1,
          x.nama,
          x.tb,
          x.bb,
          x.tensi,
          x.lp,
          x.lla,
        ]);
      }

      printTableDocument({
        title,
        sections: [{ headers, rows }],
      });
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal memproses dokumen laporan.", "", "error");
    } finally {
      setBusyKey(null);
    }
  };

  const handlePrintStunting = async (balita: any) => {
    try {
      const resPert = await fetch("/api/pertumbuhan", { cache: "no-store" });
      const pertData = resPert.ok ? await resPert.json() : [];
      const balitaPertumbuhan = Array.isArray(pertData)
        ? pertData
            .filter((p: any) => Number(p.balitaId) === Number(balita.id))
            .sort((a: any, b: any) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime())
        : [];

      printTableDocument({
        title: "LAPORAN DATA BALITA STUNTING",
        sections: [
          {
            title: "DATA BALITA",
            headers: ["No", "Nama Balita", "NIK", "JK", "Tgl Lahir", "Orang Tua", "Pos Tugas", "Alamat", "Status"],
            rows: [
              [
                1,
                balita.nama,
                balita.nik || "-",
                formatJK(balita.jenisKelamin),
                formatDate(balita.tglLahir),
                balita.nama_orang_tua ?? balita.namaIbu ?? "-",
                balita.petugas,
                balita.alamat || "-",
                balita.statusLabel,
              ],
            ],
          },
          {
            title: "RIWAYAT PERTUMBUHAN",
            headers: ["No", "Tanggal Periksa", "BB (kg)", "TB (cm)", "LK (cm)", "LILA (cm)"],
            rows: balitaPertumbuhan.map((p: any, i: number) => [
              i + 1,
              formatDate(p.tanggal),
              p.berat ?? "-",
              p.tinggi ?? "-",
              p.lingkarKepala ?? "-",
              p.lila ?? "-",
            ]),
          },
        ],
      });
    } catch (error) {
      console.error("Gagal mencetak laporan stunting:", error);
      Swal.fire("Gagal mencetak laporan balita stunting.", "", "error");
    }
  };

  const handleAction = async (category: ReportCategory, mode: "print" | "excel") => {
    try {
      setBusyKey(`${category}-${mode}`);
      const ds = await buildCategoryDataset(category);
      if (mode === "excel") {
        exportToExcel({
          filename: ds.filename,
          sheetName: ds.title.slice(0, 31),
          columns: ds.columns,
          rows: ds.rows,
        });
        toast.success(`Berhasil mengekspor ${ds.rows.length} baris ke Excel.`);
      } else {
        printTableDocument({
          title: ds.title,
          columns: ds.columns,
          rows: ds.rows,
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal memproses dokumen laporan.", "", "error");
    } finally {
      setBusyKey(null);
    }
  };

  const buildCategoryDataset = async (
    category: ReportCategory,
  ): Promise<CategoryDataset> => {
    const endpoint =
      category === "petugas"
        ? "/api/petugas"
        : category === "ibu_hamil" || category === "ibu_menyusui"
          ? "/api/ibu"
          : `/api/${category}`;
    const res = await fetch(endpoint, { cache: "no-store" });
    if (!res.ok) throw new Error("Gagal mengambil data dari database");
    const rows: any[] = await res.json();

    switch (category) {
      case "balita": {
        const computed = computeBalitaStunting(
          Array.isArray(rows) ? rows : [],
          [],
          [],
          [],
        );
        return {
          title: "LAPORAN DATA BALITA POSYANDU",
          filename: "laporan_balita",
          columns: [
            { key: "nama", label: "Nama Balita" },
            { key: "nik", label: "NIK" },
            { key: "jenis_kelamin", label: "JK", getValue: (x) => formatJK(x.jenisKelamin || x.jenis_kelamin) },
            { key: "tgl_lahir", label: "Tgl Lahir", getValue: (x) => formatDate(x.tglLahir || x.tgl_lahir) },
            { key: "nama_orang_tua", label: "Orang Tua" },
            { key: "petugas", label: "Petugas" },
            { key: "alamat", label: "Alamat" },
            { key: "statusLabel", label: "Status" },
          ],
          rows: computed,
        };
      }
      case "ibu":
        return {
          title: "LAPORAN DATA IBU HAMIL & MENYUSUI",
          filename: "laporan_ibu",
          columns: [
            { key: "nama", label: "Nama Ibu" },
            { key: "nik", label: "NIK" },
            { key: "usia", label: "Usia (Thn)" },
            { key: "status", label: "Status" },
            { key: "hpht", label: "HPHT", getValue: (x) => formatDate(x.hpht) },
            { key: "noHp", label: "No. HP" },
          ],
          rows,
        };
      case "ibu_hamil":
        return {
          title: "LAPORAN DATA IBU HAMIL DESA PEDAWANG",
          filename: "laporan_ibu_hamil",
          columns: [
            { key: "nama", label: "Nama Ibu" },
            { key: "nik", label: "NIK" },
            { key: "usia", label: "Usia (Thn)" },
            { key: "status", label: "Status" },
            { key: "hpht", label: "HPHT", getValue: (x) => formatDate(x.hpht) },
            { key: "noHp", label: "No. HP" },
          ],
          rows: rows.filter(
            (r: any) => String(r.status || "").toLowerCase() === "hamil",
          ),
        };
      case "ibu_menyusui":
        return {
          title: "LAPORAN DATA IBU MENYUSUI DESA PEDAWANG",
          filename: "laporan_ibu_menyusui",
          columns: [
            { key: "nama", label: "Nama Ibu" },
            { key: "nik", label: "NIK" },
            { key: "usia", label: "Usia (Thn)" },
            { key: "status", label: "Status" },
            { key: "hpht", label: "HPHT", getValue: (x) => formatDate(x.hpht) },
            { key: "noHp", label: "No. HP" },
          ],
          rows: rows.filter(
            (r: any) => String(r.status || "").toLowerCase() === "menyusui",
          ),
        };
      case "tk_paud":
        return {
          title: "LAPORAN DATA TK / PAUD (PRASEKOLAH)",
          filename: "laporan_tk_paud",
          columns: [
            { key: "nama", label: "Nama Anak" },
            { key: "nik", label: "NIK" },
            { key: "jenis_kelamin", label: "JK", getValue: (x: any) => formatJK(x.jenis_kelamin) },
            { key: "tgl_lahir", label: "Tgl Lahir", getValue: (x: any) => formatDate(x.tgl_lahir) },
            { key: "umur", label: "Umur" },
            { key: "jenjang", label: "Jenjang" },
            { key: "nama_sekolah", label: "Sekolah" },
            { key: "nama_orang_tua", label: "Orang Tua" },
            { key: "alamat", label: "Alamat" },
          ],
          rows,
        };
      case "remaja":
        return {
          title: "LAPORAN DATA REMAJA (ANAK SEKOLAH)",
          filename: "laporan_remaja",
          columns: [
            { key: "nama", label: "Nama Remaja" },
            { key: "nik", label: "NIK" },
            { key: "jenis_kelamin", label: "JK", getValue: (x) => formatJK(x.jenis_kelamin) },
            { key: "tgl_lahir", label: "Tgl Lahir", getValue: (x) => formatDate(x.tgl_lahir) },
            { key: "usia", label: "Usia" },
            { key: "jenjang_sekolah", label: "Jenjang" },
            { key: "tb", label: "TB (cm)" },
            { key: "bb", label: "BB (kg)" },
            { key: "tensi", label: "Tensi" },
            { key: "lla", label: "LILA (cm)" },
            { key: "lp", label: "LP (cm)" },
            { key: "keterangan", label: "Keterangan" },
          ],
          rows,
        };
      case "dewasa":
        return {
          title: "LAPORAN DATA DEWASA DESA PEDAWANG",
          filename: "laporan_dewasa",
          columns: [
            { key: "nama", label: "Nama" },
            { key: "nik", label: "NIK" },
            { key: "tgl_lahir", label: "Tgl Lahir", getValue: (x) => formatDate(x.tgl_lahir) },
            { key: "usia", label: "Usia" },
            { key: "jenis_kelamin", label: "JK", getValue: (x) => formatJK(x.jenis_kelamin) },
            { key: "bb", label: "BB (kg)" },
            { key: "tb", label: "TB (cm)" },
            { key: "lila", label: "LILA (cm)" },
            { key: "lp", label: "LP (cm)" },
            { key: "tensi", label: "Tensi" },
            { key: "alamat", label: "Alamat" },
            { key: "keterangan", label: "Keterangan" },
          ],
          rows,
        };
      case "lansia":
        return {
          title: "LAPORAN DATA LANSIA DESA PEDAWANG",
          filename: "laporan_lansia",
          columns: [
            { key: "nama", label: "Nama" },
            { key: "nik", label: "NIK" },
            { key: "usia", label: "Usia" },
            { key: "bb", label: "BB (kg)" },
            { key: "tb", label: "TB (cm)" },
            { key: "lp", label: "LP (cm)" },
            { key: "tensi", label: "Tensi" },
            { key: "gula_darah", label: "Gula Darah" },
            { key: "asam_urat", label: "Asam Urat" },
            { key: "kolesterol", label: "Kolesterol" },
          ],
          rows,
        };
      case "pertumbuhan": {
        const filteredData = pertumbuhanMonth
          ? (Array.isArray(rows) ? rows.filter((x: any) => getMonthKey(x.tanggal) === pertumbuhanMonth) : [])
          : (Array.isArray(rows) ? rows : []);
        return {
          title: "LAPORAN PERTUMBUHAN BALITA",
          filename: "laporan_pertumbuhan",
          columns: [
            { key: "namaBalita", label: "Nama Balita" },
            { key: "tanggal", label: "Tanggal Ukur", getValue: (x) => formatDate(x.tanggal) },
            { key: "berat", label: "BB (kg)" },
            { key: "tinggi", label: "TB (cm)" },
            { key: "lingkarKepala", label: "LK (cm)" },
            { key: "lila", label: "LILA (cm)" },
          ],
          rows: filteredData,
        };
      }
      case "imunisasi":
        return {
          title: "LAPORAN CATATAN IMUNISASI BALITA",
          filename: "laporan_imunisasi",
          columns: [
            { key: "namaBalita", label: "Nama Balita" },
            { key: "jenis", label: "Jenis Vaksin" },
            { key: "tanggal", label: "Tanggal", getValue: (x) => formatDate(x.tanggal) },
            { key: "nama_petugas", label: "Petugas", getValue: (x) => x.nama_petugas || x.petugas || "-" },
          ],
          rows,
        };
      case "users_mobile":
        return {
          title: "LAPORAN DATA ORANG TUA BALITA",
          filename: "laporan_orang_tua",
          columns: [
            { key: "nama_lengkap", label: "Nama Orang Tua" },
            { key: "alamat", label: "Alamat" },
            { key: "no_hp", label: "No. HP" },
          ],
          rows,
        };
      case "petugas":
        return {
          title: "LAPORAN KADER & PETUGAS POSYANDU DESA PEDAWANG",
          filename: "laporan_kader_posyandu",
          columns: [
            { key: "pos_tugas", label: "Posyandu" },
            { key: "nama_lengkap", label: "Nama Kader" },
            { key: "nik", label: "NIK" },
            { key: "jabatan", label: "Jabatan" },
            { key: "no_hp", label: "No. HP" },
            { key: "status_aktif", label: "Status", getValue: (x) => (Number(x.status_aktif) ? "Aktif" : "Nonaktif") },
          ],
          rows,
        };
      case "riwayat_pelayanan":
        return {
          title: "LAPORAN RIWAYAT PELAYANAN POSYANDU",
          filename: "laporan_riwayat_pelayanan",
          columns: [
            { key: "jenis_pelayanan", label: "Jenis Pelayanan" },
            { key: "tanggal_pelayanan", label: "Tanggal", getValue: (x) => formatDate(x.tanggal_pelayanan) },
            { key: "nama_petugas", label: "Petugas" },
            { key: "keterangan", label: "Keterangan" },
          ],
          rows,
        };
      case "jadwal":
      default:
        return {
          title: "LAPORAN JADWAL KEGIATAN POSYANDU",
          filename: "laporan_jadwal_posyandu",
          columns: [
            { key: "nama_kegiatan", label: "Nama Kegiatan" },
            {
              key: "kategori",
              label: "Kategori",
              getValue: (x) => getJadwalKategoriLabel(x.kategori, x.nama_kegiatan),
            },
            { key: "tanggal", label: "Tanggal", getValue: (x) => formatDate(x.tanggal) },
            {
              key: "jam",
              label: "Jam",
              getValue: (x) => formatRentangJam(x.jam, x.jam_selesai) || "-",
            },
            { key: "lokasi", label: "Lokasi" },
            { key: "keterangan", label: "Keterangan" },
          ],
          rows,
        };
    }
  };

  return (
    <div className='space-y-6'>
      <div className='grid grid-cols-2 gap-4 md:grid-cols-4'>
        {[
          { label: "Total Balita", val: d.balita },
          { label: "Total Dewasa", val: d.dewasa },
          { label: "Total Lansia", val: d.lansia },
          { label: "Total Remaja", val: d.remaja },
          { label: "Ibu Hamil / Menyusui", val: d.ibu },
          { label: "Kader Posyandu (Pos 1–8)", val: d.petugas },
          { label: "Rata-rata BB Balita", val: `${d.rataBerat} kg` },
          { label: "Rata-rata TB Balita", val: `${d.rataTinggi} cm` },
        ].map((item) => (
          <div key={item.label} className='card p-4 shadow-sm'>
            <div className='text-xs font-medium text-slate-500'>{item.label}</div>
            <div className='mt-1 text-2xl font-bold text-brand-700'>
              {loading ? "..." : item.val}
            </div>
          </div>
        ))}
      </div>

      <div className='card p-6 shadow-sm'>
        <div>
          <h3 className='font-semibold text-slate-900'>
            Cetak Dokumen & Export File Excel Semua Modul
          </h3>
          <p className='mt-1 text-sm text-slate-500'>
            Setiap sub-sistem Posyandu PosBunda Desa Pedawang dapat dicetak ke PDF/Printer maupun diekspor ke file Excel (.xlsx).
          </p>
        </div>

        <div className='mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {CATEGORY_CARDS.map((c) => (
            <div
              key={c.key}
              className='flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4'>
              <div>
                <h4 className='font-semibold text-slate-900'>{c.label}</h4>
                <p className='mt-0.5 text-xs text-slate-500'>{c.desc}</p>
              </div>
              <div className='mt-4 flex items-center gap-2'>
                <button
                  type='button'
                  disabled={busyKey !== null}
                  onClick={() => handleAction(c.key, "excel")}
                  className='flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50'>
                  <FileSpreadsheet className='h-4 w-4' />
                  {busyKey === `${c.key}-excel` ? "Mengekspor..." : "Export Excel"}
                </button>
                <button
                  type='button'
                  disabled={busyKey !== null}
                  onClick={() => handleAction(c.key, "print")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition disabled:opacity-50 ${c.color}`}>
                  <Printer className='h-4 w-4' />
                  {busyKey === `${c.key}-print` ? "Menyiapkan..." : "Cetak / PDF"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className='card mt-6 p-6 shadow-sm'>
        <div>
          <h3 className='font-semibold text-slate-900'>
            Cetak Laporan Pertumbuhan Balita
          </h3>
          <p className='mt-1 text-sm text-slate-500 font-normal'>
            Pilih bulan untuk mencetak laporan pertumbuhan balita pada bulan
            yang dipilih.
          </p>
        </div>
        <div className='mt-6 flex flex-col sm:flex-row gap-4 items-end'>
          <div className='relative w-full sm:max-w-xs flex-1'>
            <label className='block text-xs text-slate-600 mb-1'>
              Bulan Pertumbuhan
            </label>
            <select
              className='input w-full'
              value={pertumbuhanMonth}
              onChange={(e) => setPertumbuhanMonth(e.target.value)}>
              <option value=''>Semua Bulan</option>
              {pertumbuhanMonthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => handlePrint("pertumbuhan")}
            className='flex items-center justify-center gap-2 rounded-xl bg-amber-600 p-4 font-semibold text-white shadow-md transition duration-200 hover:bg-amber-700 active:scale-95'>
            <Printer className='h-5 w-5' /> Cetak Pertumbuhan
          </button>
        </div>
      </div>

      {stuntingList.length > 0 && (
        <div className='card p-6 shadow-sm'>
          <div>
            <h3 className='font-semibold text-slate-900'>
              Cetak Laporan Balita Stunting
            </h3>
            <p className='mt-1 text-sm text-slate-500'>
              Pilih balita yang terkategorikan stunting untuk mencetak laporan data tunggal beserta riwayat pertumbuhannya.
            </p>
          </div>
          <div className='mt-5 flex flex-col items-end gap-4 sm:flex-row'>
            <div className='relative w-full flex-1 sm:max-w-xs'>
              <label className='mb-1 block text-xs text-slate-600'>
                Nama Balita (Stunting)
              </label>
              <select
                value={selectedStuntingId ?? ""}
                onChange={(e) =>
                  setSelectedStuntingId(
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
                className='input w-full'>
                <option value=''>-- pilih balita stunting --</option>
                {stuntingList.map((x) => (
                  <option key={x.id} value={String(x.id)}>
                    {x.nama} ({x.petugas})
                  </option>
                ))}
              </select>
            </div>
            <button
              disabled={!selectedStuntingId}
              onClick={() => {
                const balita =
                  stuntingList.find((x) => x.id === selectedStuntingId) ?? null;
                if (balita) handlePrintStunting(balita);
              }}
              className='flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50'>
              <Printer className='h-4 w-4' /> Cetak Balita Terpilih
            </button>
          </div>
        </div>
      )}
    </div>
  );
}