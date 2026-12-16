"use client";
import { useState } from "react";
import Crud from "@/components/Crud";
import { calculateAgeYears } from "@/lib/age";

export default function Page() {
  const [genderFilter, setGenderFilter] = useState("");
  const [tbcFilter, setTbcFilter] = useState("");
  const [alamatFilter, setAlamatFilter] = useState("");

  return (
    <Crud
      storeKey="praremaja"
      title="Data Praremaja (6–12 Tahun)"
      searchKeys={["nama", "nik", "alamat", "tbc", "keterangan"]}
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
          key: "tbc",
          label: "TBC",
          placeholder: "Semua Status TBC",
          options: ["Negatif", "Positif", "Suspek"],
          value: tbcFilter,
          onChange: setTbcFilter,
          matchRow: (row, value) =>
            String(row.tbc ?? "").trim().toLowerCase() === value.toLowerCase(),
        },
      ]}
      fields={[
        { name: "nama", label: "Nama Praremaja", required: true },
        { name: "nik", label: "NIK" },
        { name: "alamat", label: "Alamat" },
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
        {
          name: "tgl_lahir",
          label: "Tanggal Lahir",
          type: "date",
          required: true,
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
        { name: "tb", label: "TB (cm)", type: "number" },
        { name: "bb", label: "BB (kg)", type: "number" },
        { name: "tensi", label: "Tensi" },
        { name: "lla", label: "LILA (cm)", type: "number" },
        { name: "lp", label: "Lingkar Perut (cm)", type: "number" },
        {
          name: "tb_u",
          label: "TB/U",
          type: "select",
          options: ["Normal", "Pendek", "Sangat Pendek", "Tinggi"],
        },
        {
          name: "tbc",
          label: "TBC",
          type: "select",
          options: ["Negatif", "Positif", "Suspek"],
        },
        { name: "keterangan", label: "Catatan / Keterangan" },
      ]}
      showIndex
    />
  );
}
