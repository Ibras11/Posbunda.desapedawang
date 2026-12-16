"use client";
import { useState } from "react";
import Crud from "@/components/Crud";
import { calculateAgeYears } from "@/lib/age";

export default function Page() {
  const [statusFilter, setStatusFilter] = useState("");
  const [alamatFilter, setAlamatFilter] = useState("");

  return (
    <Crud
      storeKey="ibu"
      title="Data Ibu (Hamil, Menyusui, dan Nifas)"
      searchKeys={["nama", "nik", "alamat"]}
      filters={[
        {
          key: "status",
          label: "Status",
          placeholder: "Semua Status",
          options: ["Hamil", "Menyusui", "Nifas"],
          value: statusFilter,
          onChange: setStatusFilter,
          matchRow: (row, value) =>
            String(row.status ?? "").trim().toLocaleLowerCase("id") ===
            value.trim().toLocaleLowerCase("id"),
        },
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
      ]}
      fields={[
        {
          name: "nama",
          label: "Nama Ibu",
          required: true,
          printMaxLength: 15,
        },
        { name: "nik", label: "NIK" },
        { name: "alamat", label: "Alamat" },
        {
          name: "tgl_lahir",
          label: "Tanggal Lahir",
          type: "date",
          printMaxLength: 15,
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
          label: "Usia (Tahun Otomatis)",
          printLabel: "Usia",
          type: "number",
          readOnly: true,
          valueFromRow: (row) => calculateAgeYears(row.tgl_lahir),
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["Hamil", "Menyusui", "Nifas"],
          required: true,
        },
        { name: "hpht", label: "HPHT", type: "date" },
        { name: "noHp", label: "No. HP" },
        { name: "bb", label: "BB (kg)", type: "number" },
        { name: "tb", label: "TB (cm)", type: "number" },
        { name: "lila", label: "LILA (cm)", type: "number" },
        { name: "lp", label: "Lingkar Perut (cm)", type: "number" },
        { name: "tfu", label: "TFU", type: "number" },
        { name: "tensi", label: "Tensi" },
        { name: "gula_darah", label: "Gula Darah (mg/dL)", type: "number" },
        { name: "asam_urat", label: "Asam Urat (mg/dL)", type: "number" },
        { name: "kolesterol", label: "Kolesterol (mg/dL)", type: "number" },
        {
          name: "tbc",
          label: "TBC",
          type: "select",
          options: ["Negatif", "Positif", "Suspek"],
        },
        { name: "obat_obatan", label: "Obat-obatan" },
      ]}
      printConfigFields={[
        "tgl_lahir",
        "hpht",
        "noHp",
        "bb",
        "tb",
        "lila",
        "lp",
        "tfu",
        "tensi",
        "gula_darah",
        "asam_urat",
        "kolesterol",
        "tbc",
        "obat_obatan",
      ]}
      showIndex
    />
  );
}
