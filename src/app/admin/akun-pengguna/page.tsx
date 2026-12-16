








"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Users, FileSpreadsheet, Printer, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { exportToExcel, printTableDocument } from "@/lib/exportPrint";
import { toast } from "react-hot-toast";

type UserRow = Record<string, any>;

const prioritizedColumns: Array<{ key: string; label: string }> = [
  { key: "nama_lengkap", label: "Nama Lengkap" },
  { key: "nama", label: "Nama" },
  { key: "email", label: "Email" },
  { key: "no_hp", label: "No. HP" },
  { key: "telepon", label: "Telepon" },
  { key: "created_at", label: "Dibuat" },
  { key: "updated_at", label: "Diubah" },
];

function formatLabel(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function AkunPenggunaPage() {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/users_mobile", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat akun pengguna");
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteAll = async () => {
    if (rows.length === 0) return;
    const result = await Swal.fire({
      title: "Hapus semua akun pengguna?",
      text: `Sebanyak ${rows.length} data akun pengguna mobile akan dihapus permanen dari database.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus semua!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch("/api/users_mobile?all=true", { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus semua akun pengguna");
      toast.success("Semua data akun pengguna berhasil dihapus.");
      fetchUsers();
    } catch {
      toast.error("Gagal menghapus semua akun pengguna dari database.");
    }
  };

  const activeColumns = useMemo(() => {
    if (!rows.length) {
      return prioritizedColumns.slice(0, 5);
    }

    const keys = new Set(Object.keys(rows[0]));
    const selected = prioritizedColumns.filter((column) =>
      keys.has(column.key),
    );

    if (selected.length > 0) return selected;

    return Object.keys(rows[0])
      .slice(0, 6)
      .map((key) => ({
        key,
        label: formatLabel(key),
      }));
  }, [rows]);

  const filteredRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return rows;

    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(normalized),
      ),
    );
  }, [rows, query]);

  return (
    <>
      <div className='space-y-4'>
        <div className='card p-4 sm:p-5'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex items-center gap-3'>
              <div className='grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700'>
                <Users className='h-5 w-5' />
              </div>
              <div>
                <h2 className='text-base font-semibold text-slate-900'>
                  Data Akun Pengguna Mobile
                </h2>
                <p className='text-sm text-slate-500'>
                  Sumber data langsung dari tabel users_mobile untuk relasi data
                  balita.
                </p>
              </div>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <div className='relative w-full sm:w-56'>
                <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                <input
                  className='input pl-9'
                  placeholder='Cari akun...'
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <button
                type='button'
                onClick={() => {
                  exportToExcel({
                    filename: "data_akun_pengguna_mobile",
                    sheetName: "Akun Pengguna",
                    columns: activeColumns.map((c) => ({ key: c.key, label: c.label })),
                    rows: filteredRows,
                  });
                  toast.success("Data akun pengguna berhasil diekspor.");
                }}
                className='inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100'>
                <FileSpreadsheet className='h-4 w-4' /> Export Excel
              </button>
              <button
                type='button'
                onClick={() =>
                  printTableDocument({
                    title: "DATA AKUN PENGGUNA MOBILE",
                    columns: activeColumns.map((c) => ({ key: c.key, label: c.label })),
                    rows: filteredRows,
                  })
                }
                className='inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-900'>
                <Printer className='h-4 w-4' /> Cetak / PDF
              </button>
              <button
                type='button'
                onClick={handleDeleteAll}
                disabled={loading || rows.length === 0}
                className='inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50'>
                <Trash2 className='h-4 w-4' /> Hapus Semua
              </button>
            </div>
          </div>
        </div>

        <div className='card overflow-hidden'>
          <div className='overflow-x-auto'>
            <table className='min-w-full divide-y divide-slate-100 text-sm'>
              <thead className='bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500'>
                <tr>
                  <th className='px-4 py-3'>No.</th>
                  {activeColumns.map((column) => (
                    <th key={column.key} className='px-4 py-3'>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-100'>
                {loading ? (
                  <tr>
                    <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={(activeColumns.length + 1) || 1}>
                      Memuat data akun pengguna...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={(activeColumns.length + 1) || 1}>
                      Tidak ada data akun pengguna.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, index) => (
                    <tr
                      key={String(row.id ?? index)}
                      className='hover:bg-slate-50/70'>
                      <td className='px-4 py-3 text-slate-700'>{index + 1}</td>
                      {activeColumns.map((column) => (
                        <td
                          key={column.key}
                          className='px-4 py-3 text-slate-700'>
                          {String(row[column.key] ?? "-")}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
