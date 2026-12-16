







"use client";
import { useState } from "react";
import Crud from "@/components/Crud";

export default function Page() {
  const [alamatFilter, setAlamatFilter] = useState("");

  return (
    <Crud
      storeKey="users_mobile"
      title="Data Orang Tua Balita"
      searchKeys={["nama_lengkap", "no_hp", "alamat"]}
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
        { name: "nama_lengkap", label: "Nama Orang Tua", required: true },
        { name: "alamat", label: "Alamat" },
        { name: "no_hp", label: "No. HP" },
      ]}
      showIndex
    />
  );
}
