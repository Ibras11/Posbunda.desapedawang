








"use client";

import { useEffect, useState } from "react";
import Crud, { Field, SelectOption } from "@/components/Crud";
import { getPetugasSelectOptions } from "@/lib/store";

export default function RiwayatPelayananPage() {
  const [petugasOptions, setPetugasOptions] = useState<SelectOption[]>([]);

  useEffect(() => {
    const load = async () => {
      const petugas = await getPetugasSelectOptions();
      setPetugasOptions(petugas);
    };
    load();
  }, []);

  const fields: Field[] = [
    {
      name: "jenis_pelayanan",
      label: "Jenis Pelayanan",
      type: "select",
      options: ["Penimbangan", "Imunisasi", "Konsultasi"],
      required: true,
    },
    {
      name: "tanggal_pelayanan",
      label: "Tanggal Pelayanan",
      type: "date",
      required: true,
    },
    {
      name: "petugas_id",
      label: "Petugas",
      type: "select",
      options: petugasOptions,
      displayName: "nama_petugas",
      required: true,
    },
    { name: "keterangan", label: "Keterangan", type: "text" },
  ];

  return (
    <Crud
      storeKey='riwayat_pelayanan'
      title='Riwayat Pelayanan'
      searchKeys={["jenis_pelayanan", "keterangan"]}
      fields={fields}
      showIndex
    />
  );
}
