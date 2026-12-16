"use client";
import { useState } from "react";
import Crud from "@/components/Crud";
import { normalizePosKey, usePosyanduData } from "@/lib/usePosyanduData";

export default function Page() {
  const [alamatFilter, setAlamatFilter] = useState("");
  const {
    isKader,
    petugasId,
    petugasOptions,
    petugasPosMap,
    posOptions,
    selectedPos,
    setSelectedPos,
  } = usePosyanduData();

  return (
    <>
      <Crud
        storeKey="lansia"
        title="Data Lansia (61 Tahun ke Atas)"
        searchKeys={["nama", "nik", "alamat"]}
        defaultValues={petugasId ? { petugas_id: petugasId } : undefined}
        fixedValues={petugasId ? { petugas_id: petugasId } : undefined}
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
            key: "pos",
            label: "POS",
            placeholder: "Semua POS",
            options: posOptions,
            value: selectedPos,
            onChange: setSelectedPos,
            matchRow: (row, value) =>
              petugasPosMap.get(String(row.petugas_id ?? "")) === normalizePosKey(value),
          },
        ]}
        fields={[
          { name: "nama", label: "Nama", required: true },
          { name: "nik", label: "NIK" },
          { name: "alamat", label: "Alamat" },
          {
            name: "petugas_id",
            label: "Diinput Oleh (POS)",
            type: "select",
            options: petugasOptions,
            required: !isKader,
            hideInForm: isKader,
            format: (value) =>
              petugasOptions.find((option) => String(option.value) === String(value))
                ?.label || "-",
          },
          {
            name: "usia",
            label: "Usia (Tahun)",
            type: "number",
            placeholder: "Usia dalam tahun",
          },
          { name: "bb", label: "BB (kg)", type: "number" },
          { name: "tb", label: "TB (cm)", type: "number" },
          { name: "lp", label: "LP (cm)", type: "number" },
          { name: "tensi", label: "Tensi" },
          { name: "gula_darah", label: "Gula Darah (mg/dL)", type: "number" },
          { name: "asam_urat", label: "Asam Urat (mg/dL)", type: "number" },
          { name: "kolesterol", label: "Kolesterol (mg/dL)", type: "number" },
        ]}
        showIndex
      />
    </>
  );
}