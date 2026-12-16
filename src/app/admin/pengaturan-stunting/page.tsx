









"use client";

import Crud, { Field } from "@/components/Crud";

const fields: Field[] = [
  { name: "kode", label: "Kode Aturan", type: "text", required: true },
  { name: "nama_aturan", label: "Nama Aturan", type: "text", required: true },
  { name: "sumber", label: "Sumber", type: "text" },
  { name: "jenis", label: "Jenis (tb_u/bb_u/bb_tb)", type: "text" },
  { name: "usia_bulan_mulai", label: "Usia Mulai (bulan)", type: "number" },
  { name: "usia_bulan_akhir", label: "Usia Akhir (bulan)", type: "number" },
  {
    name: "jenis_kelamin",
    label: "Jenis Kelamin",
    type: "select",
    options: [
      { label: "Semua", value: "ALL" },
      { label: "Laki-laki", value: "L" },
      { label: "Perempuan", value: "P" },
    ],
  },
  { name: "nilai_sd_m3", label: "-3 SD", type: "number" },
  { name: "nilai_sd_m2", label: "-2 SD", type: "number" },
  { name: "nilai_sd_m1", label: "-1 SD", type: "number" },
  { name: "nilai_sd0", label: "Median (0 SD)", type: "number" },
  { name: "nilai_sd1", label: "+1 SD", type: "number" },
  { name: "nilai_sd2", label: "+2 SD", type: "number" },
  { name: "nilai_sd3", label: "+3 SD", type: "number" },
  { name: "keterangan", label: "Keterangan", type: "text" },
];

export default function Page() {
  return (
    <Crud
      storeKey="pengaturan_stunting"
      title="Standar Pengaturan Stunting (WHO)"
      fields={fields}
      searchKeys={["kode", "nama_aturan", "sumber", "jenis"]}
      showIndex
    />
  );
}
