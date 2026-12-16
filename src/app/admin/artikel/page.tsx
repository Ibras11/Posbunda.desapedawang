








"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, Trash2, Search, Loader2, FileSpreadsheet, Printer } from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "react-hot-toast";
import { getSession } from "@/lib/auth";
import { exportToExcel, printTableDocument } from "@/lib/exportPrint";

type Artikel = {
  id?: number;
  judul_artikel?: string;
  jenis_artikel?: string;
  isi_artikel?: string;
  keterangan_artikel?: string;
  gambar_artikel?: string;
  petugas_id?: number | string;
  penginput?: string;
  nama_petugas?: string;
  nama_penginput?: string;
};

const JENIS_ARTIKEL = [
  "Tumbuh Kembang",
  "imunisasi",
  "kesehatan",
  "info posyandu",
  "Keluarga berencana",
  "kesehatan mental",
];





async function compressImage(file: File, maxDim = 1000, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas tidak didukung"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function ArtikelPage() {
  const [rows, setRows] = useState<Artikel[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Artikel | null>(null);
  const [form, setForm] = useState<Artikel>({ jenis_artikel: "Tumbuh Kembang" });
  const [preview, setPreview] = useState<string>("");
  const [compressing, setCompressing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [petugasId, setPetugasId] = useState<number | null>(null);
  const [sessionNama, setSessionNama] = useState("");

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const user = await getSession();
        if (!active || !user) return;
        if (user.role === "petugas_posyandu") {
          setPetugasId(Number(user.id) || null);
        } else {
          setPetugasId(null);
        }
        setSessionNama(user.nama_lengkap || user.nama || "");
      } catch (error) {
        console.error("Gagal memeriksa sesi pengguna", error);
      }
    }
    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/artikel", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data");
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error("Gagal memuat data artikel.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ jenis_artikel: "Tumbuh Kembang", petugas_id: petugasId ?? undefined });
    setPreview("");
    setOpen(true);
  };

  const openEdit = (row: Artikel) => {
    setEditing({ ...row });
    setForm({ ...row });
    setPreview(row.gambar_artikel || "");
    setOpen(true);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setCompressing(true);
      const dataUrl = await compressImage(file);
      setForm((f) => ({ ...f, gambar_artikel: dataUrl }));
      setPreview(dataUrl);
    } catch (err: any) {
      toast.error(err?.message || "Gagal memproses gambar");
    } finally {
      setCompressing(false);
    }
  };

  const removePhoto = () => {
    setForm((f) => ({ ...f, gambar_artikel: "" }));
    setPreview("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.judul_artikel) {
      toast.error("Judul artikel wajib diisi.");
      return;
    }
    
    
    try {
      setSaving(true);
      const user = await getSession();
      const isPetugas = user?.role === "petugas_posyandu";
      if (!petugasId && !form.petugas_id && isPetugas) {
        toast.error("Petugas tidak terdeteksi. Silakan login ulang.");
        return;
      }

      const payload: any = { ...form };
      payload.petugas_id = petugasId ?? form.petugas_id;
      
      const penginput = user?.nama_lengkap || user?.nama || sessionNama;
      if (penginput) payload.penginput = penginput;
      if (editing?.id) payload.id = editing.id;

      const res = await fetch("/api/artikel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Gagal menyimpan data");
      }

      toast.success(
        editing?.id ? "Data berhasil diperbarui!" : "Data berhasil ditambahkan!",
      );
      setOpen(false);
      refresh();
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan data.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    const result = await Swal.fire({
      title: "Hapus artikel ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ef4444",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/artikel?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus data");
      toast.error("Data artikel telah dihapus.");
      refresh();
    } catch (error) {
      toast.error("Gagal menghapus data dari database.");
    }
  };

  const handleDeleteAll = async () => {
    if (rows.length === 0) return;
    const result = await Swal.fire({
      title: "Hapus semua artikel?",
      text: `Sebanyak ${rows.length} artikel akan dihapus permanen dari database.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus semua!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch("/api/artikel?all=true", { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus semua artikel");
      toast.success("Semua artikel berhasil dihapus.");
      refresh();
    } catch {
      toast.error("Gagal menghapus semua artikel dari database.");
    }
  };

  const filtered = rows.filter((r) =>
    [r.judul_artikel, r.jenis_artikel, r.keterangan_artikel, r.nama_penginput, r.nama_petugas]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );

  return (
    <>
      <div className='mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center'>
        <div className='relative w-full sm:max-w-xs'>
          <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
          <input
            className='input pl-9'
            placeholder='Cari artikel...'
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <button
            type='button'
            onClick={() => {
              exportToExcel({
                filename: "data_artikel_kesehatan",
                sheetName: "Artikel",
                columns: [
                  { key: "judul_artikel", label: "Judul Artikel" },
                  { key: "jenis_artikel", label: "Jenis" },
                  { key: "keterangan_artikel", label: "Keterangan" },
                  { key: "nama_penginput", label: "Petugas", getValue: (r) => r.nama_penginput || r.nama_petugas || "-" },
                ],
                rows: filtered,
              });
              toast.success("Data artikel berhasil diekspor.");
            }}
            className='inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100'>
            <FileSpreadsheet className='h-4 w-4' /> Export Excel
          </button>
          <button
            type='button'
            onClick={() =>
              printTableDocument({
                title: "DAFTAR ARTIKEL EDUKASI POSBUNDA",
                columns: [
                  { key: "judul_artikel", label: "Judul Artikel" },
                  { key: "jenis_artikel", label: "Jenis" },
                  { key: "keterangan_artikel", label: "Keterangan" },
                  { key: "nama_penginput", label: "Petugas", getValue: (r) => r.nama_penginput || r.nama_petugas || "-" },
                ],
                rows: filtered,
              })
            }
            className='inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-900'>
            <Printer className='h-4 w-4' /> Cetak / PDF
          </button>
          <button
            type='button'
            onClick={handleDeleteAll}
            disabled={loading || rows.length === 0}
            className='inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50'>
            <Trash2 className='h-4 w-4' /> Hapus Semua
          </button>
          <button className='btn-primary py-2 text-xs sm:text-sm' onClick={openAdd}>
            <Plus className='h-4 w-4' /> Tambah Artikel
          </button>
        </div>
      </div>

      <div className='card overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='min-w-full divide-y divide-slate-100 text-sm'>
            <thead className='bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500'>
              <tr>
                <th className='px-4 py-3'>No.</th>
                <th className='px-4 py-3'>Gambar</th>
                <th className='px-4 py-3'>Judul</th>
                <th className='px-4 py-3'>Jenis</th>
                <th className='px-4 py-3'>Keterangan</th>
                <th className='px-4 py-3'>Petugas</th>
                <th className='px-4 py-3 text-right'>Aksi</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100'>
              {loading ? (
                <tr>
                  <td className='px-4 py-10 text-center text-slate-400' colSpan={7}>
                    <div className='flex items-center justify-center gap-2'>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      Memuat data dari database...
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td className='px-4 py-10 text-center text-slate-400' colSpan={7}>
                    Tidak ada data artikel.
                  </td>
                </tr>
              ) : (
                filtered.map((row, i) => (
                  <tr key={row.id ?? i} className='hover:bg-slate-50/70'>
                    <td className='px-4 py-3 text-slate-700'>{i + 1}</td>
                    <td className='px-4 py-3'>
                      {row.gambar_artikel ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.gambar_artikel}
                          alt={row.judul_artikel}
                          className='h-12 w-16 rounded object-cover'
                        />
                      ) : (
                        <div className='grid h-12 w-16 place-items-center rounded bg-slate-100 text-xs text-slate-400'>
                          -
                        </div>
                      )}
                    </td>
                    <td className='px-4 py-3 font-medium text-slate-800'>
                      {row.judul_artikel || "-"}
                    </td>
                    <td className='px-4 py-3 text-slate-700'>
                      {row.jenis_artikel || "-"}
                    </td>
                    <td className='px-4 py-3 text-slate-700'>
                      {row.keterangan_artikel || "-"}
                    </td>
                    <td className='px-4 py-3 text-slate-700'>
                      {row.nama_penginput || row.nama_petugas || "-"}
                    </td>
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

      {open && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4'
          onClick={() => setOpen(false)}>
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl'>
            <h3 className='text-lg font-semibold text-slate-900'>
              {editing?.id ? "Ubah Artikel" : "Tambah Artikel"}
            </h3>

            <div className='mt-4 space-y-3'>
              <div>
                <label className='label'>Gambar Artikel</label>
                <div className='flex items-center gap-4'>
                  <div className='grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded bg-slate-100 text-slate-400'>
                    {preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={preview}
                        alt='Preview'
                        className='h-full w-full object-cover'
                      />
                    ) : (
                      <span className='text-xs'>Gambar</span>
                    )}
                  </div>
                  <div className='flex flex-col gap-2'>
                    <input
                      ref={fileRef}
                      type='file'
                      accept='image/*'
                      className='block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100'
                      onChange={handleFile}
                    />
                    {preview && (
                      <button
                        type='button'
                        onClick={removePhoto}
                        className='w-fit text-xs text-red-600 hover:underline'>
                        Hapus gambar
                      </button>
                    )}
                  </div>
                </div>
                {compressing && (
                  <p className='mt-1 flex items-center gap-1 text-xs text-slate-400'>
                    <Loader2 className='h-3 w-3 animate-spin' /> Mengompresi
                    gambar...
                  </p>
                )}
                <p className='mt-1 text-xs text-slate-400'>
                  Gambar otomatis dikompres (maks. 1000px, JPEG kualitas 70%).
                </p>
              </div>

              <div>
                <label className='label'>Judul Artikel *</label>
                <input
                  className='input'
                  required
                  value={form.judul_artikel ?? ""}
                  onChange={(e) => setForm({ ...form, judul_artikel: e.target.value })}
                />
              </div>

              <div>
                <label className='label'>Jenis Artikel</label>
                <select
                  className='input'
                  value={form.jenis_artikel ?? "Tumbuh Kembang"}
                  onChange={(e) => setForm({ ...form, jenis_artikel: e.target.value })}>
                  {JENIS_ARTIKEL.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='label'>Keterangan</label>
                <input
                  className='input'
                  value={form.keterangan_artikel ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, keterangan_artikel: e.target.value })
                  }
                />
              </div>

              <div>
                <label className='label'>Isi Artikel</label>
                <textarea
                  className='input min-h-[120px]'
                  value={form.isi_artikel ?? ""}
                  onChange={(e) => setForm({ ...form, isi_artikel: e.target.value })}
                />
              </div>

              <div className='rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700'>
                {editing?.id
                  ? `Petugas: ${form.nama_penginput || form.nama_petugas || (petugasId ? `ID ${petugasId}` : "-")}`
                  : `Petugas: ${sessionNama || (petugasId ? `ID ${petugasId}` : "-")}`}
                <span className='block text-brand-500'>
                  (penginput otomatis terisi dari login Anda)
                </span>
              </div>
            </div>

            <div className='mt-6 flex justify-end gap-2'>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='btn-ghost'>
                Batal
              </button>
              <button className='btn-primary' disabled={saving || compressing}>
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
