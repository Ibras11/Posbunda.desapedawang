







"use client";
import { useEffect, useState } from "react";
import Crud, { type SelectOption } from "@/components/Crud";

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

export default function Page() {
  const [alamatFilter, setAlamatFilter] = useState("");
  const [jenisKelaminFilter, setJenisKelaminFilter] = useState("");
  const [parentOptions, setParentOptions] = useState<SelectOption[]>([]);

  useEffect(() => {
    let active = true;
    async function loadParentOptions() {
      try {
        const [parentsResponse, tkResponse] = await Promise.all([
          fetch("/api/users_mobile", { cache: "no-store" }),
          fetch("/api/tk_paud", { cache: "no-store" }),
        ]);
        if (!parentsResponse.ok || !tkResponse.ok) {
          throw new Error("Gagal memuat data orang tua atau TK/PAUD");
        }

        const [parents, tkRows] = await Promise.all([
          parentsResponse.json(),
          tkResponse.json(),
        ]);
        if (!Array.isArray(parents) || !Array.isArray(tkRows)) {
          throw new Error("Format data orang tua atau TK/PAUD tidak valid");
        }

        const options = new Map<string, SelectOption>();
        parents.forEach((parent: any) => {
          const name = String(parent.nama_lengkap || parent.nama || "").trim();
          if (!name) return;
          const key = name.toLocaleLowerCase("id");
          options.set(key, {
            value: name,
            label: [name, parent.no_hp || parent.email].filter(Boolean).join(" - "),
          });
        });
        tkRows.forEach((row: any) => {
          const name = String(row.nama_orang_tua ?? "").trim();
          const key = name.toLocaleLowerCase("id");
          if (name && !options.has(key)) {
            options.set(key, { value: name, label: `${name} (data lama)` });
          }
        });

        if (active) setParentOptions(Array.from(options.values()));
      } catch (error) {
        console.error("Gagal memuat pilihan orang tua untuk TK/PAUD", error);
      }
    }

    loadParentOptions();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Crud
      storeKey="tk_paud"
      title="Data TK / PAUD (Prasekolah)"
      searchKeys={["nama", "nik", "nama_sekolah", "nama_orang_tua"]}
      filters={[
        {
          key: "alamat",
          label: "Alamat",
          placeholder: "Semua Alamat",
          options: [],
          optionsFromField: "alamat",
          value: alamatFilter,
          onChange: setAlamatFilter,
          matchRow: (row, value) =>
            String(row.alamat ?? "").trim().toLocaleLowerCase("id") ===
            value.trim().toLocaleLowerCase("id"),
        },
        {
          key: "jenis_kelamin",
          label: "Jenis Kelamin",
          placeholder: "Semua Jenis Kelamin",
          options: [
            { label: "Laki-laki", value: "L" },
            { label: "Perempuan", value: "P" },
          ],
          value: jenisKelaminFilter,
          onChange: setJenisKelaminFilter,
          matchRow: (row, value) =>
            String(row.jenis_kelamin ?? "").trim().toUpperCase() === value,
        },
      ]}
      fields={[
        { name: "nama", label: "Nama Anak", required: true },
        { name: "nik", label: "NIK" },
        {
          name: "jenis_kelamin",
          label: "Jenis Kelamin",
          type: "select",
          options: [
            { label: "Laki-laki", value: "L" },
            { label: "Perempuan", value: "P" },
          ],
          format: (val) => {
            if (!val) return "-";
            return String(val).toUpperCase() === "P" ? "Perempuan" : "Laki-laki";
          },
          required: true,
        },
        {
          name: "tgl_lahir",
          label: "Tanggal Lahir",
          type: "date",
          required: true,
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
          format: (val, r) => hitungUmurTeks(r.tgl_lahir) || val || "-",
        },
        {
          name: "jenjang",
          label: "Jenjang Prasekolah",
          type: "select",
          options: ["TK", "PAUD", "KB"],
          required: true,
        },
        { name: "nama_sekolah", label: "Nama TK / PAUD" },
        {
          name: "nama_orang_tua",
          label: "Nama Orang Tua",
          type: "select",
          options: parentOptions,
        },
        { name: "alamat", label: "Alamat" },
        { name: "bb", label: "BB (kg)", type: "number" },
        { name: "tb", label: "TB (cm)", type: "number" },
        { name: "lila", label: "LILA (cm)", type: "number" },
      ]}
      showIndex
    />
  );
}
