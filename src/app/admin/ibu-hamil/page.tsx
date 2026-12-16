







"use client";
import { useState } from "react";
import Crud from "@/components/Crud";

export default function Page() {
  const [alamatFilter, setAlamatFilter] = useState("");

  return (
    <Crud
      storeKey="ibu"
      title="Data Ibu Hamil"
      searchKeys={["nama", "nik", "alamat"]}
      defaultValues={{ status: "Hamil" }}
      fixedValues={{ status: "Hamil" }}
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
      ]}
      fields={[
        { name: "nama", label: "Nama Ibu", required: true },
        { name: "nik", label: "NIK" },
        { name: "alamat", label: "Alamat" },
        { name: "usia", label: "Usia", type: "number" },
        {
          name: "status",
          label: "Status",
          hideInForm: true,
        },
        { name: "hpht", label: "HPHT", type: "date" },
        { name: "noHp", label: "No. HP" },
      ]}
      showIndex
      printSingleLineRows
    />
  );
}
