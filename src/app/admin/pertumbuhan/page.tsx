







"use client";

import { useEffect, useState } from "react";
import Crud, { type Field, type SelectOption } from "@/components/Crud";
import { normalizePosKey, usePosyanduData } from "@/lib/usePosyanduData";

type BalitaOption = SelectOption & { petugasId?: number };

export default function Page() {
  const [balitaOptions, setBalitaOptions] = useState<BalitaOption[]>([]);
  const {
    petugasPosMap,
    posOptions,
    selectedPos,
    setSelectedPos,
  } = usePosyanduData();

  useEffect(() => {
    let active = true;
    const loadOptions = async () => {
      try {
        const response = await fetch("/api/balita", { cache: "no-store" });
        if (!response.ok) throw new Error("Gagal memuat data balita");
        const data = await response.json();
        if (active && Array.isArray(data)) {
          setBalitaOptions(
            data.map((balita: any) => ({
              value: Number(balita.id),
              label: balita.nama,
              petugasId: balita.petugas_id,
            })),
          );
        }
      } catch (error) {
        console.error("Gagal memuat opsi balita untuk pertumbuhan", error);
      }
    };

    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const visibleBalitaOptions = balitaOptions
    .filter((option) => {
      const selectedPosKey = normalizePosKey(selectedPos);
      if (!selectedPosKey) return true;
      return petugasPosMap.get(String(option.petugasId ?? "")) === selectedPosKey;
    })
    .map(({ value, label }) => ({ value, label }));

  const fields: Field[] = [
    {
      name: "balitaId",
      label: "Nama Balita",
      type: "select",
      options: visibleBalitaOptions,
      required: true,
      displayName: "balita_nama",
    },
    { name: "tanggal", label: "Tanggal Pengukuran", type: "date", required: true },
    { name: "berat", label: "Berat (kg)", type: "number" },
    { name: "tinggi", label: "Tinggi (cm)", type: "number" },
    { name: "lingkarKepala", label: "Lingkar Kepala (cm)", type: "number" },
    { name: "lila", label: "LiLa (cm)", type: "number" },
    { name: "pos_tugas", label: "POS", hideInForm: true },
  ];

  return (
    <>
      <Crud
        storeKey='pertumbuhan'
        title='Data Pertumbuhan Balita'
        searchKeys={["balita_nama", "pos_tugas"]}
        filters={[
          {
            key: "pos",
            label: "POS",
            placeholder: "Semua POS",
            options: posOptions,
            value: selectedPos,
            onChange: setSelectedPos,
            matchRow: (row, value) =>
              normalizePosKey(row.pos_tugas) === normalizePosKey(value),
          },
        ]}
        fields={fields}
        monthField='tanggal'
        showIndex
      />
    </>
  );
}
