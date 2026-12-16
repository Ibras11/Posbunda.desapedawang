











"use client";
import Crud, { SelectOption } from "@/components/Crud";
import { useEffect, useMemo, useRef, useState } from "react";
import { getSession } from "@/lib/auth";
import { parseExcelDate } from "@/lib/exportPrint";

function normalizePosLabel(val: unknown): string {
  return String(val ?? "").trim().replace(/\s+/g, " ");
}

function normalizePosKey(val: unknown): string {
  return normalizePosLabel(val).toLowerCase();
}

function compactKey(val: unknown): string {
  return String(val ?? "").trim().replace(/\s+/g, "").toLowerCase();
}

export default function Page() {
  const [parentOptions, setParentOptions] = useState<SelectOption[]>([]);
  const [parents, setParents] = useState<any[]>([]);
  const [petugasOptions, setPetugasOptions] = useState<SelectOption[]>([]);
  const [petugasList, setPetugasList] = useState<any[]>([]);
  const [petugasLoaded, setPetugasLoaded] = useState(false);
  const [pertumbuhan, setPertumbuhan] = useState<any[]>([]);
  const [stuntingStandards, setStuntingStandards] = useState<any[]>([]);
  const [petugasId, setPetugasId] = useState<number | null>(null);
  const [kaderPos, setKaderPos] = useState<string>("");
  const [selectedAlamat, setSelectedAlamat] = useState<string>("");
  const [selectedPos, setSelectedPos] = useState<string>("");
  const posInitializedRef = useRef(false);
  const hasUserChangedPosRef = useRef(false);

  const { posOptions, petugasPosMap } = useMemo(() => {
    const posMap = new Map<string, string>();
    const idToPos = new Map<string, string>();

    petugasList.forEach((p: any) => {
      const label = normalizePosLabel(p.pos_tugas);
      if (!label) return;
      const key = label.toLowerCase();
      if (!posMap.has(key)) posMap.set(key, label);
      idToPos.set(String(p.id), key);
    });

    if (kaderPos) {
      const key = normalizePosKey(kaderPos);
      if (key && !posMap.has(key)) posMap.set(key, normalizePosLabel(kaderPos));
    }

    const sortedLabels = Array.from(posMap.values()).sort((a, b) =>
      a.localeCompare(b, "id", { numeric: true, sensitivity: "base" }),
    );

    return {
      posOptions: sortedLabels,
      petugasPosMap: idToPos,
    };
  }, [petugasList, kaderPos]);

  useEffect(() => {
    let active = true;
    async function applySession() {
      try {
        const user = await getSession();
        if (!active || !user) return;
        const roleLower = String(user.role || "").toLowerCase();
        const isKader =
          roleLower === "petugas_posyandu" ||
          roleLower === "kader" ||
          Boolean(user.pos_tugas);

        let matchedPetugas: any = null;

        if (roleLower === "petugas_posyandu") {
          const uid = Number(user.id) || null;
          setPetugasId(uid);
          if (uid && petugasList.length) {
            matchedPetugas = petugasList.find((p: any) => Number(p.id) === uid) ?? null;
          }
        } else {
          setPetugasId(null);
          const candidates = [user.nama_lengkap, user.nama, user.username]
            .map((v) => normalizePosKey(v))
            .filter(Boolean);
          const compactCandidates = candidates.map((v) => compactKey(v)).filter(Boolean);

          if (candidates.length && petugasList.length) {
            matchedPetugas =
              petugasList.find((p: any) => {
                const vals = [p.nama_lengkap, p.pos_tugas, p.username]
                  .map((v) => normalizePosKey(v))
                  .filter(Boolean);
                const compactVals = vals.map((v) => compactKey(v)).filter(Boolean);
                return (
                  vals.some((v) => candidates.includes(v)) ||
                  compactVals.some((v) => compactCandidates.includes(v))
                );
              }) ?? null;

            if (!matchedPetugas && isKader) {
              matchedPetugas =
                petugasList.find((p: any) => {
                  const pos = normalizePosKey(p.pos_tugas);
                  const posCompact = compactKey(p.pos_tugas);
                  if (!pos) return false;
                  const escaped = pos.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                  const tokenRegex = new RegExp(`(^|[^a-z0-9])${escaped}(?![a-z0-9])`, "i");
                  return (
                    candidates.some((c) => tokenRegex.test(c)) ||
                    compactCandidates.some((c) => c === posCompact)
                  );
                }) ?? null;
            }
            setPetugasId(matchedPetugas ? Number(matchedPetugas.id) : null);
          }
        }

        if (!isKader) return;

        const rawPos = normalizePosLabel(matchedPetugas?.pos_tugas ?? user.pos_tugas);
        if (!rawPos) return;

        const canonical =
          posOptions.find((opt) => normalizePosKey(opt) === normalizePosKey(rawPos)) ??
          rawPos;
        setKaderPos(canonical);

        if (!posInitializedRef.current) {
          setSelectedPos(canonical);
          posInitializedRef.current = true;
        } else if (petugasLoaded && !hasUserChangedPosRef.current) {
          setSelectedPos(canonical);
        }
      } catch (error) {
        console.error("Gagal memeriksa sesi pengguna", error);
      }
    }

    void applySession();
    return () => {
      active = false;
    };
  }, [petugasList, petugasLoaded, posOptions]);

  useEffect(() => {
    async function getMobileUsers() {
      try {
        const res = await fetch("/api/users_mobile");
        if (res.ok) {
          const data = await res.json();
          setParents(data);
          setParentOptions(
            data.map((u: any) => ({
              value: u.id,
              label: `${u.nama_lengkap || u.nama || "Tanpa Nama"} (${u.no_hp || u.email || `ID ${u.id}`})`,
            })),
          );
        }
      } catch (err) {
        console.error("Gagal memuat opsi akun mobile", err);
      }
    }
    getMobileUsers();

    async function getPetugas() {
      try {
        const res = await fetch("/api/petugas", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setPetugasList(data);
            setPetugasOptions(
              data.map((p: any) => ({ value: p.id, label: p.pos_tugas || "Tanpa Nama" })),
            );
          }
        }
      } catch (err) {
        console.error("Gagal memuat opsi petugas", err);
      } finally {
        setPetugasLoaded(true);
      }
    }
    getPetugas();

    async function loadStatusData() {
      try {
        const [resPertumbuhan, resStandar] = await Promise.all([
          fetch("/api/pertumbuhan", { cache: "no-store" }),
          fetch("/api/pengaturan_stunting", { cache: "no-store" }),
        ]);
        if (resPertumbuhan.ok) setPertumbuhan(await resPertumbuhan.json());
        if (resStandar.ok) setStuntingStandards(await resStandar.json());
      } catch (err) {
        console.error("Gagal memuat data status stunting", err);
      }
    }
    loadStatusData();
  }, []);

  const mapBalitaImportRow = (r: Record<string, any>) => {
    const toNull = (v: any) => (v == null || String(v).trim() === "" ? null : String(v).trim());
    const nama = toNull(r["Nama Balita"] ?? r["nama"] ?? r["Nama Anak"] ?? r["Nama"]);
    if (!nama) return null;

    const jkRaw = toNull(r["Jenis Kelamin"] ?? r["jenisKelamin"] ?? r["jenis_kelamin"] ?? r["JK"]);
    let jenisKelamin: string | null = null;
    if (jkRaw) {
      const jkLower = jkRaw.toLowerCase();
      if (/^(1|l|laki|laki-laki|male|pria|cowok)$/.test(jkLower)) jenisKelamin = "L";
      else if (/^(2|f|p|perempuan|female|wanita)$/.test(jkLower)) jenisKelamin = "F";
    }

    const parentName = toNull(r["Nama Orang Tua"] ?? r["nama_orang_tua"] ?? r["Orang Tua"]);
    const parent = parentName
      ? parents.find((p) => String(p.nama_lengkap || p.nama || "").toLowerCase() === parentName.toLowerCase())
      : null;

    const obj: Record<string, any> = {
      nama,
      nik: toNull(r["NIK"] ?? r["nik"]),
      jenisKelamin,
      tglLahir: parseExcelDate(r["Tanggal Lahir (YYYY-MM-DD)"] ?? r["Tanggal Lahir"] ?? r["tglLahir"]),
      alamat: toNull(r["Alamat"] ?? r["alamat"]),
    };
    if (parent) obj.user_mobile_id = parent.id;
    else if (parentName) obj.namaIbu = parentName;
    if (petugasId) obj.petugas_id = petugasId;
    Object.keys(obj).forEach((k) => (obj[k] == null || obj[k] === undefined) && delete obj[k]);
    return obj;
  };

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
  function getWhoThreshold(map: Record<number, number>, ageMonths: number): number {
    if (Object.keys(map).length === 0) return 0;
    let threshold = map[0] ?? 0;
    for (const m of allAges) {
      if (ageMonths >= m) threshold = map[m] ?? threshold;
      else break;
    }
    return threshold;
  }
  function hitungUmurTeks(birthStr: string): string {
    if (!birthStr) return "";
    const birth = new Date(birthStr);
    if (isNaN(birth.getTime())) return "";
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    if (now.getDate() < birth.getDate()) months -= 1;
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years < 0) return "0 bulan";
    if (years === 0) return `${months} bulan`;
    if (months === 0) return `${years} tahun`;
    return `${years} tahun ${months} bulan`;
  }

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

  const latestPerBalita: Record<number, any> = {};
  pertumbuhan.forEach((p: any) => {
    const id = Number(p.balitaId);
    const t = new Date(p.tanggal).getTime();
    const cur = latestPerBalita[id];
    if (!cur || t > new Date(cur.tanggal).getTime()) latestPerBalita[id] = p;
  });

  const RISK_MARGIN = 3.4;

  const statusLabel: Record<
    "normal" | "resiko" | "stunting",
    { label: string; bg: string; text: string; dot: string }
  > = {
    normal: { label: "Normal", bg: "bg-emerald-100", text: "text-emerald-800", dot: "bg-emerald-500" },
    resiko: { label: "Resiko", bg: "bg-amber-100", text: "text-amber-800", dot: "bg-amber-500" },
    stunting: { label: "Stunting", bg: "bg-red-100", text: "text-red-800", dot: "bg-red-500" },
  };

  const computeStatusText = (r: any): "Normal" | "Resiko" | "Stunting" | "Belum Data" => {
    const p = latestPerBalita[Number(r.id)];
    if (!p || !Number(p.tinggi)) return "Belum Data";
    const birth = r.tglLahir || r.tgl_lahir;
    if (!birth) return "Belum Data";
    const isGirl = /^(f|p|perempuan|female|wanita)$/i.test(
      r.jenisKelamin || r.jenis_kelamin || "",
    );
    const age = ageInMonths(birth, p.tanggal);
    const threshold = getWhoThreshold(isGirl ? stdMapGirl : stdMapBoy, age);
    const tinggi = Number(p.tinggi);
    if (tinggi < threshold) return "Stunting";
    if (tinggi < threshold + RISK_MARGIN) return "Resiko";
    return "Normal";
  };

  return (
    <>
      <Crud
        storeKey='balita'
        title='Data Balita'
        onImportRow={mapBalitaImportRow}
        defaultValues={petugasId ? { petugas_id: petugasId } : undefined}
        fixedValues={petugasId ? { petugas_id: petugasId } : undefined}
        filters={[
          {
            key: "alamat",
            label: "Alamat/Desa",
            placeholder: "Semua Alamat/Desa",
            options: [],
            optionsFromField: "alamat",
            value: selectedAlamat,
            onChange: setSelectedAlamat,
            matchRow: (r, val) => normalizePosKey(r.alamat) === normalizePosKey(val),
          },
          {
            key: "pos",
            label: "POS",
            placeholder: "Semua POS",
            options: posOptions,
            value: selectedPos,
            onChange: (val) => {
              hasUserChangedPosRef.current = true;
              setSelectedPos(val);
            },
            matchRow: (r, val) => {
              const targetKey = normalizePosKey(val);
              if (!targetKey) return true;
              if (!petugasLoaded) {
                return petugasId ? Number(r.petugas_id) === petugasId : true;
              }
              const rowPosKey = petugasPosMap.get(String(r.petugas_id ?? ""));
              return rowPosKey === targetKey;
            },
          },
        ]}
        searchKeys={["nama", "nik", "namaIbu", "nama_orang_tua", "alamat"]}
        fields={[
          {
            name: "user_mobile_id",
            label: "Nama Orang Tua",
            type: "select",
            options: parentOptions,
            required: false,
            displayName: "nama_orang_tua",
          },
          {
            name: "petugas_id",
            label: "Pos Tugas",
            type: "select",
            options: petugasOptions,
            required: false,
            hideInForm: true,
            format: (val) => {
              const o = petugasOptions.find((p) => String(p.value) === String(val));
              return o ? o.label : "-";
            },
          },
          { name: "nama", label: "Nama Balita", required: true },
          { name: "nik", label: "NIK" },
          {
            name: "jenisKelamin",
            label: "Jenis Kelamin",
            type: "select",
            options: [
              { label: "Laki-laki", value: "L" },
              { label: "Perempuan", value: "F" },
            ],
            format: (val) => {
              if (val == null || val === "") return "-";
              const v = String(val).toLowerCase();
              return /^(f|p|perempuan|female|wanita)$/.test(v) ? "Perempuan" : "Laki-laki";
            },
            required: false,
          },
          {
            name: "tglLahir",
            label: "Tanggal Lahir",
            type: "date",
            required: false,
            onInputChange: (val, form) => {
              const umurInput = form.elements.namedItem("umur") as HTMLInputElement | null;
              if (umurInput) {
                umurInput.value = hitungUmurTeks(val);
              }
            },
          },
          {
            name: "umur",
            label: "Umur (Otomatis)",
            readOnly: true,
            placeholder: "Otomatis dari tanggal lahir",
            format: (val, r) =>
              hitungUmurTeks(r.tglLahir || r.tgl_lahir) || val || "-",
          },
          { name: "alamat", label: "Alamat" },
          {
            name: "status",
            label: "Status Gizi",
            hideInForm: true,
            format: (_val: any, r: any) => computeStatusText(r),
            render: (_val: any, r: any) => {
              const text = computeStatusText(r);
              if (text === "Belum Data") {
                return (
                  <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold'>
                    <span className='h-2 w-2 rounded-full bg-slate-400' />
                    Belum Data
                  </span>
                );
              }
              const key = text.toLowerCase() as keyof typeof statusLabel;
              const c = statusLabel[key];
              return (
                <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full ${c.bg} ${c.text} text-xs font-semibold`}>
                  <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                  {c.label}
                </span>
              );
            },
          },
        ]}
        showIndex
      />
    </>
  );
}
