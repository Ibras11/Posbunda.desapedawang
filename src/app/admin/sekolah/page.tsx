"use client";
import { useState } from "react";
import Crud from "@/components/Crud";
import { calculateAgeYears } from "@/lib/age";

const schoolLevels = ["SD", "SMP", "SMA"] as const;

export default function Page() {
  const [levelFilter, setLevelFilter] = useState("");
  const [alamatFilter, setAlamatFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");

  return (
    <Crud
      storeKey="sekolah"
      title="Data Sekolah"
      searchKeys={["nama", "nik", "alamat", "jenjang_sekolah"]}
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
          value: genderFilter,
          onChange: setGenderFilter,
          matchRow: (row, value) =>
            String(row.jenis_kelamin ?? "").trim().toUpperCase() === value,
        },
        {
          key: "jenjang_sekolah",
          label: "Jenjang Sekolah",
          placeholder: "Semua Jenjang",
          options: [...schoolLevels],
          value: levelFilter,
          onChange: setLevelFilter,
          matchRow: (row, value) =>
            String(row.jenjang_sekolah ?? "").trim().toUpperCase() === value,
        },
      ]}
      fields={[
        { name: "nama", label: "Nama", required: true },
        { name: "nik", label: "NIK" },
        {
          name: "jenjang_sekolah",
          label: "Jenjang Sekolah",
          type: "select",
          options: [...schoolLevels],
          required: true,
        },
        {
          name: "tgl_lahir",
          label: "Tanggal Lahir",
          type: "date",
          onInputChange: (value, form) => {
            const ageInput = form.elements.namedItem("usia") as HTMLInputElement | null;
            if (ageInput) {
              const age = calculateAgeYears(value);
              ageInput.value = age === null ? "" : String(age);
            }
          },
        },
        {
          name: "usia",
          label: "Usia (Tahun, Otomatis)",
          type: "number",
          readOnly: true,
        },
        {
          name: "jenis_kelamin",
          label: "Jenis Kelamin",
          type: "select",
          options: [
            { label: "Laki-laki", value: "L" },
            { label: "Perempuan", value: "P" },
          ],
          format: (value) => {
            if (!value) return "-";
            return String(value).toUpperCase() === "P" ? "Perempuan" : "Laki-laki";
          },
        },
        { name: "alamat", label: "Alamat" },
        { name: "tb", label: "TB (cm)", type: "number" },
        { name: "bb", label: "BB (kg)", type: "number" },
        { name: "tensi", label: "Tensi" },
        { name: "lla", label: "LILA (cm)", type: "number" },
        { name: "lp", label: "Lingkar Perut (cm)", type: "number" },
        {
          name: "tbc",
          label: "TBC",
          type: "select",
          options: ["Negatif", "Positif", "Suspek"],
        },
        { name: "keterangan", label: "Keterangan" },
      ]}
      showIndex
    />
  );
}
