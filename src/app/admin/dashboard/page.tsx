









"use client";
import { useEffect, useState } from "react";
import {
  Baby,
  HeartHandshake,
  Syringe,
  LineChart,
  CalendarDays,
  Users,
  FileSpreadsheet,
  Printer,
  ChevronDown,
} from "lucide-react";
import { Pagination, ConfigProvider } from "antd";
import { exportToExcel, printTableDocument } from "@/lib/exportPrint";
import { formatRentangJam } from "@/lib/jadwalRutin";
import { toast } from "react-hot-toast";
import AIChatbot from "@/components/AIChatbot";

type GiziItem = {
  nama: string;
  bb: number;
  tb: number;
  umur: number;
  threshold: number;
  tanggal: string;
  keterangan: string;
};

type PrintCategory = "all" | "stunting" | "risiko" | "normal";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    balita: 0,
    users: 0,
    ibu: 0,
    imunisasi: 0,
    pertumbuhan: 0,
    jadwal: 0,
  });
  const [giziStats, setGiziStats] = useState({
    normal: 0,
    risiko: 0,
    stunting: 0,
  });
  const [giziData, setGiziData] = useState({
    normal: [] as GiziItem[],
    risiko: [] as GiziItem[],
    stunting: [] as GiziItem[],
  });
  const [nearestJadwal, setNearestJadwal] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    normal: { current: 1, pageSize: 5 },
    risiko: { current: 1, pageSize: 5 },
    stunting: { current: 1, pageSize: 5 },
  });
  const [expandedCard, setExpandedCard] = useState<"normal" | "risiko" | "stunting" | null>(null);
  const [printCategory, setPrintCategory] = useState<PrintCategory>("all");

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        
        const [
          resBalita,
          resUsers,
          resIbu,
          resImunisasi,
          resPertumbuhan,
          resJadwal,
        ] = await Promise.all([
          fetch("/api/balita", { cache: "no-store" }),
          fetch("/api/users_mobile", { cache: "no-store" }),
          fetch("/api/ibu", { cache: "no-store" }),
          fetch("/api/imunisasi", { cache: "no-store" }),
          fetch("/api/pertumbuhan", { cache: "no-store" }),
          fetch("/api/jadwal", { cache: "no-store" }).catch(() => null), 
        ]);

        const dataBalita = resBalita.ok ? await resBalita.json() : [];
        const dataUsers = resUsers.ok ? await resUsers.json() : [];
        const dataIbu = resIbu.ok ? await resIbu.json() : [];
        const dataImunisasi = resImunisasi.ok ? await resImunisasi.json() : [];
        const dataPertumbuhan = resPertumbuhan.ok
          ? await resPertumbuhan.json()
          : [];
        const dataJadwal =
          resJadwal && resJadwal.ok ? await resJadwal.json() : [];

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const threeDaysLater = new Date(today);
        threeDaysLater.setDate(today.getDate() + 3);

        const upcomingJadwal = dataJadwal
          .filter((j: any) => {
            const eventDate = new Date(j.tanggal);
            eventDate.setHours(0, 0, 0, 0);
            return eventDate >= today && eventDate <= threeDaysLater;
          })
          .sort((a: any, b: any) => {
            const dateA = new Date(a.tanggal);
            const dateB = new Date(b.tanggal);
            if (dateA.getTime() !== dateB.getTime())
              return dateA.getTime() - dateB.getTime();
            return (a.jam || "").localeCompare(b.jam || "");
          });

        if (upcomingJadwal.length > 0) {
          const j = upcomingJadwal[0];
          const eventDate = new Date(j.tanggal);
          setNearestJadwal({
            ...j,
            tanggal_formatted: eventDate.toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            }),
          });
        } else {
          setNearestJadwal(null);
        }

        
        setStats({
          balita: dataBalita.length,
          users: dataUsers.length,
          ibu: dataIbu.length,
          imunisasi: dataImunisasi.length,
          pertumbuhan: dataPertumbuhan.length,
          jadwal: dataJadwal.length || 1, 
        });

        
        let stuntingStandards: any[] = [];
        try {
          const resSt = await fetch("/api/pengaturan_stunting", {
            cache: "no-store",
          });
          if (resSt.ok) {
            stuntingStandards = await resSt.json();
          }
        } catch (e) {
          console.error("Gagal memuat pengaturan stunting", e);
        }
        const stdMapBoy: Record<number, number> = {};
        const stdMapGirl: Record<number, number> = {};
        stuntingStandards.forEach((s: any) => {
          const jk = (s.jenis_kelamin || "").toUpperCase();
          const umur = Number(s.usia_bulan_mulai);
          const sdM2 = Number(s.nilai_sd_m2);
          if (isNaN(umur) || isNaN(sdM2)) return;
          if (jk === "L") stdMapBoy[umur] = sdM2;
          else if (jk === "P") stdMapGirl[umur] = sdM2;
        });
        const allAges = Array.from(
          new Set([
            ...Object.keys(stdMapBoy).map(Number),
            ...Object.keys(stdMapGirl).map(Number),
          ]),
        ).sort((a, b) => a - b);
        function getWhoThresholdFromMap(
          map: Record<number, number>,
          ageMonths: number,
        ): number {
          if (Object.keys(map).length === 0) return 0;
          let threshold = map[0] ?? 0;
          for (const m of allAges) {
            if (ageMonths >= m) threshold = map[m] ?? threshold;
            else break;
          }
          return threshold;
        }

        const birthMap: Record<number, string> = {};
        const genderMap: Record<number, string> = {};
        const nameMap: Record<number, string> = {};
        dataBalita.forEach((b: any) => {
          birthMap[Number(b.id)] = b.tglLahir || b.tgl_lahir;
          genderMap[Number(b.id)] = b.jenisKelamin || b.jenis_kelamin;
          nameMap[Number(b.id)] = b.nama || b.nama_balita || "-";
        });

        function ageInMonths(birth: string, measure: string): number {
          if (!birth || !measure) return 0;
          const d1 = new Date(birth);
          const d2 = new Date(measure);
          if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
          let months =
            (d2.getFullYear() - d1.getFullYear()) * 12 +
            (d2.getMonth() - d1.getMonth());
          if (d2.getDate() < d1.getDate()) months -= 1;
          return months < 0 ? 0 : months;
        }

        
        const RISK_MARGIN = 3.4;

        let normal = 0;
        let risiko = 0;
        let stunting = 0;
        const normalItems: GiziItem[] = [];
        const risikoItems: GiziItem[] = [];
        const stuntingItems: GiziItem[] = [];

        dataPertumbuhan.forEach((p: any) => {
          const tinggi = Number(p.tinggi);
          const berat = Number(p.berat);
          if (!tinggi || tinggi <= 0) return; 

          const id = Number(p.balitaId);
          const birth = birthMap[id];
          if (!birth) return; 
          const isGirl = /^(f|p|perempuan|female|wanita)$/i.test(
            genderMap[id] || "",
          );
          const age = ageInMonths(birth, p.tanggal);
          const threshold = getWhoThresholdFromMap(
            isGirl ? stdMapGirl : stdMapBoy,
            age,
          );
          const nama = nameMap[id] || "-";
          const tanggal = p.tanggal || "-";

          let status: "normal" | "risiko" | "stunting";
          let keterangan: string;

          if (tinggi < threshold) {
            status = "stunting";
            keterangan = `TB rendah (${tinggi} cm < standar ${threshold} cm)`;
          } else if (tinggi < threshold + RISK_MARGIN) {
            status = "risiko";
            keterangan = `TB mendekati batas stunting (${tinggi} cm, standar ${threshold} cm)`;
          } else {
            status = "normal";
            keterangan = `TB normal (${tinggi} cm ≥ standar ${threshold} cm)`;
          }

          const item: GiziItem = {
            nama,
            bb: berat,
            tb: tinggi,
            umur: age,
            threshold,
            tanggal,
            keterangan,
          };

          if (status === "stunting") {
            stunting++;
            stuntingItems.push(item);
          } else if (status === "risiko") {
            risiko++;
            risikoItems.push(item);
          } else {
            normal++;
            normalItems.push(item);
          }
        });

        
        if (dataPertumbuhan.length === 0) {
          setGiziStats({ normal: 0, risiko: 0, stunting: 0 });
          setGiziData({ normal: [], risiko: [], stunting: [] });
        } else {
          setGiziStats({ normal, risiko, stunting });
          setGiziData({ normal: normalItems, risiko: risikoItems, stunting: stuntingItems });
        }
      } catch (error) {
        console.error("Gagal mengambil data database ke dashboard:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  
  const totalGizi = giziStats.normal + giziStats.risiko + giziStats.stunting;
  const pctNormal = totalGizi ? (giziStats.normal / totalGizi) * 100 : 0;
  const pctRisiko = totalGizi ? (giziStats.risiko / totalGizi) * 100 : 0;
  const pctStunting = totalGizi ? (giziStats.stunting / totalGizi) * 100 : 0;

  
  const strokeNormal = `${pctNormal} ${100 - pctNormal}`;
  const strokeRisiko = `${pctRisiko} ${100 - pctRisiko}`;
  const strokeStunting = `${pctStunting} ${100 - pctStunting}`;

  const offsetNormal = 0;
  const offsetRisiko = 100 - pctNormal;
  const offsetStunting = 100 - pctNormal - pctRisiko;

  const cards = [
    {
      t: "Total Balita",
      v: stats.balita,
      icon: Baby,
      c: "from-brand-500 to-brand-700",
    },
    {
      t: "Jumlah Orang Tua",
      v: stats.users,
      icon: Users,
      c: "from-indigo-500 to-indigo-700",
    },
    {
      t: "Ibu Hamil/Menyusui",
      v: stats.ibu,
      icon: HeartHandshake,
      c: "from-pink-500 to-pink-700",
    },
    {
      t: "Data Imunisasi",
      v: stats.imunisasi,
      icon: Syringe,
      c: "from-emerald-500 to-emerald-700",
    },
    {
      t: "Catatan Pertumbuhan",
      v: stats.pertumbuhan,
      icon: LineChart,
      c: "from-amber-500 to-amber-700",
    },
  ];

  const handleExportDashboard = () => {
    const allItems = [
      ...giziData.normal.map((x) => ({ status: "Normal", ...x })),
      ...giziData.risiko.map((x) => ({ status: "Risiko Stunting", ...x })),
      ...giziData.stunting.map((x) => ({ status: "Stunting", ...x })),
    ];
    exportToExcel({
      filename: "ringkasan_status_gizi_balita",
      sheetName: "Status Gizi Balita",
      columns: [
        { key: "status", label: "Status Gizi" },
        { key: "nama", label: "Nama Balita" },
        { key: "umur", label: "Umur (bln)" },
        { key: "bb", label: "BB (kg)" },
        { key: "tb", label: "TB (cm)" },
        { key: "threshold", label: "Batas WHO -2SD (cm)" },
        { key: "keterangan", label: "Keterangan" },
      ],
      rows: allItems,
    });
    toast.success("Ringkasan status gizi berhasil diekspor ke Excel.");
  };

  const handlePrintDashboard = () => {
    const itemsByCategory = {
      normal: giziData.normal.map((x) => ({ status: "Normal", ...x })),
      risiko: giziData.risiko.map((x) => ({ status: "Risiko Stunting", ...x })),
      stunting: giziData.stunting.map((x) => ({ status: "Stunting", ...x })),
    };
    const allItems = [
      ...itemsByCategory.normal,
      ...itemsByCategory.risiko,
      ...itemsByCategory.stunting,
    ];
    const categoryLabels: Record<PrintCategory, string> = {
      all: "Semua Kategori",
      normal: "Normal",
      risiko: "Risiko Stunting",
      stunting: "Stunting",
    };
    const selectedItems =
      printCategory === "all" ? allItems : itemsByCategory[printCategory];
    const selectedLabel = categoryLabels[printCategory];

    printTableDocument({
      title: `LAPORAN BALITA ${selectedLabel.toUpperCase()}`,
      subtitle: `Kategori: ${selectedLabel}`,
      sections: [
        {
          title: `DAFTAR BALITA - ${selectedLabel.toUpperCase()}`,
          headers: ["No", "Status", "Nama Balita", "Umur (bln)", "BB (kg)", "TB (cm)", "Keterangan"],
          rows: selectedItems.map((it, idx) => [
            idx + 1,
            it.status,
            it.nama,
            it.umur,
            it.bb,
            it.tb,
            it.keterangan,
          ]),
        },
      ],
      includeIndex: false,
    });
  };

  return (
    <>
      <div className='mb-4 flex flex-wrap items-center justify-end gap-2'>
        <button
          type='button'
          onClick={handleExportDashboard}
          className='inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-700 shadow-sm transition hover:bg-blue-100'>
          <FileSpreadsheet className='h-4 w-4' /> Export Excel Ringkasan
        </button>
        <label className='flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700'>
          <span>Data cetak</span>
          <select
            aria-label='Kategori data yang dicetak'
            className='bg-transparent text-xs font-semibold outline-none'
            value={printCategory}
            onChange={(event) =>
              setPrintCategory(event.target.value as PrintCategory)
            }>
            <option value='all'>Semua</option>
            <option value='stunting'>Stunting</option>
            <option value='risiko'>Risiko Stunting</option>
            <option value='normal'>Normal</option>
          </select>
        </label>
        <button
          type='button'
          onClick={handlePrintDashboard}
          className='inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-slate-900'>
          <Printer className='h-4 w-4' /> Cetak / PDF Ringkasan
        </button>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5'>
        {cards.map(({ t, v, icon: Icon, c }) => (
          <div
            key={t}
            className={`card bg-gradient-to-br ${c} p-5 text-white shadow-sm`}>
            <Icon className='h-6 w-6 opacity-80' />
            <div className='mt-3 text-3xl font-bold'>{loading ? "..." : v}</div>
            <div className='text-sm opacity-80'>{t}</div>
          </div>
        ))}
      </div>

      <div className='mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3'>
        <div className='card p-5 lg:col-span-2 lg:border-r lg:border-slate-200 flex flex-col justify-between shadow-sm'>
          <div>
            <h3 className='font-semibold text-slate-900'>
              Status Gizi & Risiko Stunting
            </h3>
            <p className='mt-1 text-sm text-slate-500'>
              Persentase kondisi kesehatan balita berdasarkan standar WHO (batas
              tinggi badan menurut usia).
            </p>
          </div>

          <div className='mt-6 flex flex-col items-center justify-around gap-6 sm:flex-row'>
            <div className='relative flex h-36 w-36 items-center justify-center flex-shrink-0'>
              <svg viewBox='0 0 42 42' className='h-full w-full -rotate-90'>
                <circle
                  cx='21'
                  cy='21'
                  r='15.915'
                  fill='transparent'
                  stroke='#f1f5f9'
                  strokeWidth='4.5'
                />

                <circle
                  cx='21'
                  cy='21'
                  r='15.915'
                  fill='transparent'
                  stroke='#22c55e'
                  strokeWidth='4.5'
                  strokeDasharray={strokeNormal}
                  strokeDashoffset={offsetNormal}
                />

                <circle
                  cx='21'
                  cy='21'
                  r='15.915'
                  fill='transparent'
                  stroke='#eab308'
                  strokeWidth='4.5'
                  strokeDasharray={strokeRisiko}
                  strokeDashoffset={offsetRisiko}
                />

                <circle
                  cx='21'
                  cy='21'
                  r='15.915'
                  fill='transparent'
                  stroke='#ef4444'
                  strokeWidth='4.5'
                  strokeDasharray={strokeStunting}
                  strokeDashoffset={offsetStunting}
                />
              </svg>

              <div className='absolute flex flex-col items-center justify-center text-center'>
                <span className='text-2xl font-bold text-slate-800'>
                  {loading ? "..." : totalGizi}
                </span>
                <span className='text-[10px] uppercase tracking-wider text-slate-400 font-medium'>
                  Balita
                </span>
              </div>
            </div>

            <div className='w-full max-w-[240px] space-y-3'>
              <div className='flex items-center justify-between text-sm'>
                <div className='flex items-center gap-2'>
                  <span className='h-3 w-3 rounded-full bg-emerald-500' />
                  <span className='text-slate-600 font-medium'>
                    Gizi Baik / Normal
                  </span>
                </div>
                <span className='font-semibold text-slate-800'>
                  {loading ? "..." : giziStats.normal} Balita
                </span>
              </div>

              <div className='flex items-center justify-between text-sm'>
                <div className='flex items-center gap-2'>
                  <span className='h-3 w-3 rounded-full bg-amber-500' />
                  <span className='text-slate-600 font-medium'>
                    Risiko Stunting
                  </span>
                </div>
                <span className='font-semibold text-slate-800'>
                  {loading ? "..." : giziStats.risiko} Balita
                </span>
              </div>

              <div className='flex items-center justify-between text-sm'>
                <div className='flex items-center gap-2'>
                  <span className='h-3 w-3 rounded-full bg-red-500' />
                  <span className='text-slate-600 font-medium'>
                    Stunting / Gizi Buruk
                  </span>
                </div>
                <span className='font-semibold text-slate-800'>
                  {loading ? "..." : giziStats.stunting} Balita
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className='card border-t-4 border-brand-500 p-5 shadow-sm'>
          <div className='flex items-center gap-2 text-brand-600'>
            <CalendarDays className='h-5 w-5' />
            <h3 className='font-semibold text-slate-900'>Jadwal Terdekat</h3>
          </div>
          <div className='mt-4 text-sm'>
            {nearestJadwal ? (
              <div className='rounded-xl bg-brand-50 p-4'>
                <div className='font-semibold text-brand-700'>
                  {nearestJadwal.nama_kegiatan}
                </div>
                <div className='text-slate-600'>
                  {nearestJadwal.tanggal_formatted}
                  {formatRentangJam(nearestJadwal.jam, nearestJadwal.jam_selesai)
                    ? ` · ${formatRentangJam(nearestJadwal.jam, nearestJadwal.jam_selesai)}`
                    : ""}
                </div>
                <div className='text-slate-500'>{nearestJadwal.lokasi}</div>
              </div>
            ) : (
              <div className='rounded-xl bg-slate-50 p-4 text-center text-slate-500'>
                Tidak Ada Jadwal Terdekat
              </div>
            )}
          </div>
        </div>
      </div>

      <div className='mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-3'>
        {[
          {
            t: "Balita Normal",
            color: "text-emerald-700",
            bg: "bg-emerald-50",
            borderColor: "border-emerald-200",
            items: giziData.normal,
            count: giziStats.normal,
            empty: "Tidak ada balita normal",
            key: "normal",
          },
          {
            t: "Balita Risiko Stunting",
            color: "text-amber-700",
            bg: "bg-amber-50",
            borderColor: "border-amber-200",
            items: giziData.risiko,
            count: giziStats.risiko,
            empty: "Tidak ada balita risiko stunting",
            key: "risiko",
          },
          {
            t: "Balita Stunting",
            color: "text-rose-700",
            bg: "bg-rose-50",
            borderColor: "border-rose-200",
            items: giziData.stunting,
            count: giziStats.stunting,
            empty: "Tidak ada balita stunting",
            key: "stunting",
          },
        ].map(({ t, color, bg, borderColor, items, count, empty, key }) => {
          const paginationKey = key as "normal" | "risiko" | "stunting";
          const cardKey = key as "normal" | "risiko" | "stunting";
          const currentPage = pagination[paginationKey].current;
          const pageSize = pagination[paginationKey].pageSize;
          const startIndex = (currentPage - 1) * pageSize;
          const endIndex = startIndex + pageSize;
          const displayItems = items.slice(startIndex, endIndex);
          const isExpanded = expandedCard === cardKey;

          const toggleCard = () => setExpandedCard(isExpanded ? null : cardKey);

          return (
            <div key={t} className={`card border p-4 shadow-sm flex flex-col h-full ${borderColor}`}>
              <div
                className='flex items-center justify-between mb-3 cursor-pointer group select-none'
                onClick={toggleCard}
              >
                <div className='flex items-center gap-2'>
                  <h3 className={`font-semibold text-slate-900 ${color}`}>{t}</h3>
                </div>
                <div className='flex items-center gap-1.5'>
                  <span className={`text-xs font-semibold ${color}`}>{count} balita</span>
                  <ChevronDown
                    className={`h-4 w-4 ${color} transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                  />
                </div>
              </div>

              <div className='flex-grow overflow-y-auto max-h-[200px] space-y-1.5'>
                {loading ? (
                  <div className='py-3 text-center text-slate-400 text-sm'>Memuat...</div>
                ) : items.length === 0 ? (
                  <div className='py-4 text-center text-slate-400 text-sm'>{empty}</div>
                ) : (
                  <>
                    {displayItems.map((item, i) => (
                      <div
                        key={`${t}-${startIndex + i}`}
                        className='flex items-center justify-between px-2 py-1.5 rounded border border-slate-100 bg-slate-50/50 cursor-pointer hover:bg-slate-100 transition select-none'
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCard();
                        }}
                      >
                        <div className='flex items-center gap-2 min-w-0'>
                          <span className='text-xs font-medium text-slate-900 truncate'>{item.nama}</span>
                          <span className='text-xs text-slate-500 truncate ml-1'>{item.keterangan}</span>
                        </div>
                        <span className='text-[10px] text-slate-400 font-medium'>Lihat detail</span>
                      </div>
                    ))}
                    {items.length > pageSize && (
                      <div className='px-2 py-1 text-[10px] text-slate-400 text-center italic'>
                        Tampil {displayItems.length} dari {items.length} balita
                      </div>
                    )}
                  </>
                )}
              </div>

              {isExpanded && (
                <div className='mt-3 pt-3 border-t border-slate-100'>
                  <div className='overflow-x-auto flex-grow min-h-[160px]'>
                    <table className='w-full text-sm text-slate-600'>
                      <thead>
                        <tr className={`border-b text-xs uppercase text-slate-400 ${bg}`}>
                          <th className='text-left pb-2 font-semibold text-black'>No</th>
                          <th className='text-left pb-2 font-semibold text-black'>Nama Balita</th>
                          <th className='text-left pb-2 font-semibold text-black'>Umur (bln)</th>
                          <th className='text-left pb-2 font-semibold text-black'>BB (kg)</th>
                          <th className='text-left pb-2 font-semibold text-black'>TB (cm)</th>
                          <th className='text-left pb-2 font-semibold text-black'>Keterangan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayItems.map((item, i) => (
                          <tr key={`${t}-${startIndex + i}`} className='border-b last:border-b-0'>
                            <td className='py-2 text-slate-500'>{startIndex + i + 1}</td>
                            <td className='py-2 font-medium text-slate-900'>{item.nama}</td>
                            <td className='py-2 text-slate-500'>{item.umur}</td>
                            <td className='py-2 text-slate-500'>{item.bb > 0 ? item.bb : "-"}</td>
                            <td className='py-2 text-slate-500'>{item.tb > 0 ? item.tb : "-"}</td>
                            <td className='py-2 text-sm text-slate-600'>{item.keterangan}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {items.length > 5 && (
                    <div className='mt-4 pt-4 border-t flex justify-center'>
                      <ConfigProvider
                        theme={{
                          token: {
                            colorPrimary: "#16a34a",
                            controlItemBgActive: "#16a34a",
                            controlItemBgActiveHover: "#15803d",
                            colorPrimaryHover: "#15803d",
                            colorPrimaryBorder: "#16a34a",
                          },
                        }}
                      >
                        <Pagination
                          current={currentPage}
                          pageSize={pageSize}
                          total={items.length}
                          onChange={(page) => {
                            setPagination({
                              ...pagination,
                              [paginationKey]: { ...pagination[paginationKey], current: page },
                            });
                          }}
                          size="small"
                          showSizeChanger={false}
                          showQuickJumper={items.length > 20}
                          style={{ marginTop: "0px" }}
                        />
                      </ConfigProvider>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <AIChatbot />
    </>
  );
}
