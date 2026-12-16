









"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  UserCog,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "react-hot-toast";

type UserRow = Record<string, any>;

const prioritizedColumns: Array<{ key: string; label: string }> = [
  { key: "username", label: "Username" },
  { key: "nama", label: "Nama" },
  { key: "role", label: "Peran" },
  { key: "password", label: "Password" },
  { key: "created_at", label: "Dibuat" },
  { key: "updated_at", label: "Diubah" },
];

function formatLabel(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function PenggunaAdminPage() {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: "",
    nama: "",
    role: "admin",
    password: "",
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/users", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat pengguna admin");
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

  const activeColumns = useMemo(() => {
    if (!rows.length) {
      return prioritizedColumns.slice(0, 6);
    }

    const keys = new Set(Object.keys(rows[0]));
    const selected = prioritizedColumns.filter((column) =>
      keys.has(column.key),
    );

    if (selected.length > 0) return selected;

    return Object.keys(rows[0])
      .slice(0, 6)
      .map((key) => ({ key, label: formatLabel(key) }));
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

  const resetForm = () => {
    setEditingId(null);
    setForm({
      username: "",
      nama: "",
      role: "admin",
      password: "",
    });
  };

  const openEdit = (row: UserRow) => {
    setEditingId(Number(row.id));
    setForm({
      username: String(row.username ?? ""),
      nama: String(row.nama ?? ""),
      role: String(row.role ?? "admin").toLowerCase() === "kader" ? "kader" : "admin",
      password: "",
    });
    setOpen(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || (!editingId && !form.password)) {
      toast.error(
        editingId
          ? "Username wajib diisi."
          : "Username dan password wajib diisi.",
      );
      return;
    }

    try {
      setSaving(true);
      const payload: Record<string, any> = {
        username: form.username.trim(),
        nama: form.nama.trim() || form.username.trim(),
        role: form.role,
      };
      if (editingId) {
        payload.id = editingId;
        if (form.password.trim()) {
          payload.password = form.password;
        }
      } else {
        payload.password = form.password;
      }

      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Gagal menyimpan pengguna admin");

      toast.success(
        editingId
          ? "Pengguna admin berhasil diperbarui!"
          : "Pengguna admin berhasil ditambahkan!",
      );
      setOpen(false);
      resetForm();
      fetchUsers();
    } catch (error) {
      toast.error("Gagal menyimpan pengguna admin ke database.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: any) => {
    const result = await Swal.fire({
      title: "Hapus pengguna admin ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ef4444",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/users?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus data");

      toast.success("Pengguna admin telah dihapus.");
      fetchUsers();
    } catch (error) {
      toast.error("Gagal menghapus pengguna admin dari database.");
    }
  };

  return (
    <>
      <div className='space-y-4'>
        <div className='card p-4 sm:p-5'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex items-center gap-3'>
              <div className='grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700'>
                <UserCog className='h-5 w-5' />
              </div>
              <div>
                <h2 className='text-base font-semibold text-slate-900'>
                  Data Pengguna Admin
                </h2>
                <p className='text-sm text-slate-500'>
                  Sumber data langsung dari tabel users di database.
                </p>
              </div>
            </div>

            <div className='flex w-full flex-wrap items-center gap-2 sm:w-auto'>
              <div className='relative w-full sm:w-56'>
                <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                <input
                  className='input pl-9'
                  placeholder='Cari pengguna admin...'
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <button
                className='btn-primary justify-center py-2 text-xs sm:text-sm'
                onClick={() => {
                  resetForm();
                  setOpen(true);
                }}>
                <Plus className='h-4 w-4' /> Tambah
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
                  <th className='px-4 py-3 text-right'>Aksi</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-100'>
                {loading ? (
                  <tr>
                    <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={activeColumns.length + 2}>
                      Memuat data pengguna admin...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={activeColumns.length + 2}>
                      Tidak ada data pengguna admin.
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
                          {column.key === "password"
                            ? row.password
                              ? "••••••••"
                              : "-"
                            : String(row[column.key] ?? "-")}
                        </td>
                      ))}
                      <td className='px-4 py-3 text-right'>
                        <div className='inline-flex gap-1'>
                          <button
                            onClick={() => openEdit(row)}
                            className='rounded-lg p-2 text-brand-600 hover:bg-brand-50'
                            aria-label='Ubah'>
                            <Pencil className='h-4 w-4' />
                          </button>
                          <button
                            onClick={() => handleDelete(row.id)}
                            className='rounded-lg p-2 text-red-600 hover:bg-red-50'
                            aria-label='Hapus'>
                            <Trash2 className='h-4 w-4' />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {open && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4'
          onClick={() => setOpen(false)}>
          <form
            onSubmit={handleAdd}
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl'>
            <h3 className='text-lg font-semibold text-slate-900'>
              {editingId ? "Ubah Pengguna Admin" : "Tambah Pengguna Admin"}
            </h3>
            <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <div>
                <label className='label'>Username</label>
                <input
                  className='input'
                  required
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                />
              </div>
              <div>
                <label className='label'>
                  Password {editingId ? "(kosongkan jika tidak diubah)" : ""}
                </label>
                <input
                  className='input'
                  type='password'
                  required={!editingId}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>
              <div>
                <label className='label'>Nama</label>
                <input
                  className='input'
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                />
              </div>
              <div className='sm:col-span-2'>
                <label className='label'>Role</label>
                <select
                  className='input'
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value='admin'>Admin</option>
                  <option value='kader'>Kader</option>
                </select>
              </div>
            </div>
            <div className='mt-6 flex justify-end gap-2'>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='btn-ghost'>
                Batal
              </button>
              <button className='btn-primary' disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
