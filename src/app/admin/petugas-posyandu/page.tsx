









"use client";

import { useEffect, useRef, useState } from "react";
import {
  Pencil,
  Plus,
  Trash2,
  Search,
  Loader2,
} from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "react-hot-toast";

type Petugas = {
  id?: number;
  nama_lengkap?: string;
  username?: string;
  nik?: string;
  profesi?: string;
  jabatan?: string;
  no_hp?: string;
  password?: string;
  pos_tugas?: string;
  foto_profil?: string;
  status_aktif?: number;
};

const emptyForm: Petugas = {
  nama_lengkap: "",
  username: "",
  nik: "",
  profesi: "Kader Posyandu",
  jabatan: "Kader",
  no_hp: "",
  password: "",
  pos_tugas: "",
  foto_profil: "",
  status_aktif: 1,
};





async function compressImage(
  file: File,
  maxDim = 800,
  quality = 0.7,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid"));
      img.onload = () => {
        let { width, height } = img;
        if (width < 300 || height < 300) {
          return reject(
            new Error("Ukuran foto minimal 300x300 px. Pilih foto yang lebih besar."),
          );
        }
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

export default function PetugasPosyanduPage() {
  const [rows, setRows] = useState<Petugas[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Petugas | null>(null);
  const [form, setForm] = useState<Petugas>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [nikValid, setNikValid] = useState<boolean | null>(null);
  const [hpValid, setHpValid] = useState<boolean | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [compressing, setCompressing] = useState(false);
  const [laporan, setLaporan] = useState<
    Array<{
      pos_tugas: string;
      jumlah_balita: number;
      jumlah_stunting: number;
    }>
  >([]);
  const [laporanLoading, setLaporanLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/petugas", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data");
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error("Gagal memuat data petugas.");
    } finally {
      setLoading(false);
    }
  };

  const fetchLaporan = async () => {
    try {
      setLaporanLoading(true);
      const res = await fetch("/api/laporan-pos-tugas", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat laporan");
      const data = await res.json();
      setLaporan(Array.isArray(data?.data) ? data.data : []);
    } catch (error) {
      console.error(error);
    } finally {
      setLaporanLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    fetchLaporan();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setNikValid(null);
    setHpValid(null);
    setPreview("");
    setOpen(true);
  };

  const openEdit = (row: Petugas) => {
    setEditing({ ...row });
    const { password, ...rest } = row;
    
    setForm({ ...emptyForm, ...rest, profesi: "Kader Posyandu" });
    setNikValid(null);
    setHpValid(null);
    setPreview(row.foto_profil || "");
    setOpen(true);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setCompressing(true);
      const dataUrl = await compressImage(file);
      setForm((f) => ({ ...f, foto_profil: dataUrl }));
      setPreview(dataUrl);
    } catch (err: any) {
      toast.error(err?.message || "Gagal memproses gambar");
    } finally {
      setCompressing(false);
    }
  };

  const removePhoto = () => {
    setForm((f) => ({ ...f, foto_profil: "" }));
    setPreview("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama_lengkap) {
      toast.error("Nama lengkap wajib diisi.");
      return;
    }

    const newErrors: Record<string, string> = {};
    let valid = true;

    if (form.nik && form.nik.trim()) {
      const nik = String(form.nik).trim();
      if (nik.length < 16) {
        newErrors.nik = "Jumlah nomor belum sesuai";
        valid = false;
      } else {
        const duplicate = rows.find(
          (r) =>
            (editing?.id == null || Number(r.id) !== Number(editing.id)) &&
            String(r.nik ?? "") === nik,
        );
        if (duplicate) {
          newErrors.nik = "NIK sudah digunakan";
          valid = false;
        }
      }
    }

    if (form.no_hp && form.no_hp.trim()) {
      const hp = String(form.no_hp).trim();
      if (hp.length < 10) {
        newErrors.no_hp = "Jumlah nomor belum sesuai";
        valid = false;
      }
    }

    setErrors(newErrors);
    if (!valid) return;

    try {
      setSaving(true);
      const payload: any = { ...form };
      if (!String(payload.username || "").trim() && String(payload.pos_tugas || "").trim()) {
        payload.username = String(payload.pos_tugas).trim().toLowerCase();
      }
      if (editing?.id) payload.id = editing.id;
      
      if (editing?.id && !payload.password) delete payload.password;

      const res = await fetch("/api/petugas", {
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
      title: "Hapus petugas ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ef4444",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/petugas?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus data");
      toast.error("Data petugas telah dihapus.");
      refresh();
    } catch (error) {
      toast.error("Gagal menghapus data dari database.");
    }
  };

  const handleDeleteAll = async () => {
    if (rows.length === 0) return;
    const result = await Swal.fire({
      title: "Hapus semua data petugas?",
      text: `Sebanyak ${rows.length} data petugas posyandu akan dihapus permanen dari database.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus semua!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch("/api/petugas?all=true", { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus semua data petugas");
      toast.success("Semua data petugas berhasil dihapus.");
      refresh();
      fetchLaporan();
    } catch {
      toast.error("Gagal menghapus semua data petugas dari database.");
    }
  };

  const filtered = rows.filter((r) =>
    [r.nama_lengkap, r.username, r.nik, r.profesi, r.jabatan, r.no_hp, r.pos_tugas]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );

  return (
    <>
      <div className='mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
        <div className='relative w-full sm:w-64'>
          <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
          <input
            className='input pl-9'
            placeholder='Cari kader / username / pos tugas / NIK...'
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <button
            type='button'
            onClick={handleDeleteAll}
            disabled={loading || rows.length === 0}
            className='inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 shadow-sm transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50'>
            <Trash2 className='h-4 w-4' />
            <span>Hapus Semua</span>
          </button>
          <button className='btn-primary py-2 text-xs sm:text-sm' onClick={openAdd}>
            <Plus className='h-4 w-4' /> Tambah Petugas
          </button>
        </div>
      </div>

      <div className='card overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='min-w-full divide-y divide-slate-100 text-sm'>
            <thead className='bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500'>
              <tr>
                <th className='px-4 py-3'>No.</th>
                <th className='px-4 py-3'>Foto</th>
                <th className='px-4 py-3'>Nama Lengkap</th>
                <th className='px-4 py-3'>Username Login</th>
                <th className='px-4 py-3'>NIK</th>
                <th className='px-4 py-3'>Jabatan / Profesi</th>
                <th className='px-4 py-3'>No. HP</th>
                <th className='px-4 py-3'>Pos Tugas</th>
                <th className='px-4 py-3'>Status</th>
                <th className='px-4 py-3 text-right'>Aksi</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100'>
              {loading ? (
                <tr>
                  <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={10}>
                      <div className='flex items-center justify-center gap-2'>
                        <Loader2 className='h-4 w-4 animate-spin' />
                        Memuat data dari database...
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={10}>
                      Tidak ada data petugas.
                  </td>
                </tr>
              ) : (
                filtered.map((row, i) => (
                  <tr key={row.id ?? i} className='hover:bg-slate-50/70'>
                    <td className='px-4 py-3 text-slate-700'>{i + 1}</td>
                    <td className='px-4 py-3'>
                      {row.foto_profil ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.foto_profil}
                          alt={row.nama_lengkap}
                          className='h-10 w-10 rounded-full object-cover'
                        />
                      ) : (
                        <div className='grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xs text-slate-400'>
                          -
                        </div>
                      )}
                    </td>
                    <td className='px-4 py-3 font-medium text-slate-800'>
                      {row.nama_lengkap || "-"}
                    </td>
                    <td className='px-4 py-3'>
                      <span className='inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700'>
                        {row.username || (row.pos_tugas ? row.pos_tugas.toLowerCase() : "-")}
                      </span>
                    </td>
                    <td className='px-4 py-3 text-slate-700 font-mono text-xs'>
                      {row.nik || "-"}
                    </td>
                    <td className='px-4 py-3 text-slate-700'>
                      {row.jabatan || row.profesi || "-"}
                    </td>
                    <td className='px-4 py-3 text-slate-700'>
                      {row.no_hp || "-"}
                    </td>
                    <td className='px-4 py-3 text-slate-700'>
                      {row.pos_tugas || "-"}
                    </td>
                    <td className='px-4 py-3'>
                      {Number(row.status_aktif) ? (
                        <span className='inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700'>
                          Aktif
                        </span>
                      ) : (
                        <span className='inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500'>
                          Nonaktif
                        </span>
                      )}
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

      <div className='mt-8'>
        <div className='mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h3 className='text-lg font-semibold text-slate-900'>
              Jumlah Data per Pos Tugas
            </h3>
            <p className='text-sm text-slate-500'>
              Rekapitulasi jumlah balita &amp; status stunting dari tiap Pos Posyandu
            </p>
          </div>
        </div>

        <div className='card overflow-hidden'>
          <div className='overflow-x-auto'>
            <table className='min-w-full divide-y divide-slate-100 text-sm'>
              <thead className='bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500'>
                <tr>
                  <th className='px-4 py-3'>No.</th>
                <th className='px-4 py-3'>POS</th>
                  <th className='px-4 py-3 text-center'>Jumlah Balita</th>
                  <th className='px-4 py-3 text-center font-semibold'>Balita Stunting</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-100'>
                {laporanLoading ? (
                  <tr>
                    <td
                        className='px-4 py-10 text-center text-slate-400'
                        colSpan={4}>
                      <div className='flex items-center justify-center gap-2'>
                        <Loader2 className='h-4 w-4 animate-spin' />
                        Memuat laporan...
                      </div>
                    </td>
                  </tr>
                ) : laporan.length === 0 ? (
                  <tr>
                    <td
                        className='px-4 py-10 text-center text-slate-400'
                        colSpan={4}>
                      Tidak ada data pos tugas.
                    </td>
                  </tr>
                ) : (
                  laporan.map((item, i) => (
                    <tr key={i} className='hover:bg-slate-50/70'>
                      <td className='px-4 py-3 text-slate-700'>{i + 1}</td>
                      <td className='px-4 py-3 font-medium text-slate-800'>
                        {item.pos_tugas}
                      </td>
                      <td className='px-4 py-3 text-center text-slate-700'>
                        {item.jumlah_balita}
                      </td>
                      <td className='px-4 py-3 text-center text-brand-700 font-medium'>
                        {item.jumlah_stunting}
                      </td>
                    </tr>
                  ))
                )}
                <tr className='bg-brand-50 font-semibold'>
                  <td className='px-4 py-3'>Total</td>
                  <td className='px-4 py-3 text-slate-700'>
                    {laporan.length} pos
                  </td>
                  <td className='px-4 py-3 text-center text-slate-700'>
                    {laporan.reduce((a, c) => a + c.jumlah_balita, 0)}
                  </td>
                  <td className='px-4 py-3 text-center text-brand-700'>
                    {laporan.reduce((a, c) => a + c.jumlah_stunting, 0)}
                  </td>
                </tr>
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
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl'>
            <h3 className='text-lg font-semibold text-slate-900'>
              {editing?.id ? "Ubah Petugas Posyandu" : "Tambah Petugas Posyandu"}
            </h3>

            <div className='mt-4 space-y-3'>
              <div>
                <label className='label'>Foto Profil</label>
                <div className='flex items-center gap-4'>
                  <div className='grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-slate-100 text-slate-400'>
                    {preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={preview}
                        alt='Preview'
                        className='h-full w-full object-cover'
                      />
                    ) : (
                      <span className='text-xs'>Foto</span>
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
                        Hapus foto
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
                  Gambar otomatis dikompres (maks. 800px, JPEG kualitas 70%).
                </p>
              </div>

              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div>
                  <label className='label'>Nama Lengkap *</label>
                  <input
                    className='input'
                    required
                    value={form.nama_lengkap ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, nama_lengkap: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='label'>NIK</label>
                  <input
                    className={
                      'input ' +
                      (nikValid === false
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : nikValid === true
                          ? 'border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                          : '')
                    }
                    value={form.nik ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm({ ...form, nik: val });
                      if (errors.nik) setErrors((p) => { const n = { ...p }; delete n.nik; return n; });
                      const trimmed = val.trim();
                      if (trimmed === '') {
                        setNikValid(null);
                      } else if (trimmed.length < 16) {
                        setNikValid(false);
                      } else {
                        setNikValid(true);
                      }
                    }}
                  />
                  {errors.nik && (
                    <span className='text-xs text-red-600 mt-1 block'>{errors.nik}</span>
                  )}
                  {nikValid === false && !errors.nik && (
                    <span className='text-xs text-red-600 mt-1 block'>NIK kurang dari 16</span>
                  )}
                </div>
              </div>

              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div>
                  <label className='label'>Jabatan</label>
                  <select
                    className='input'
                    value={form.jabatan ?? "Kader"}
                    onChange={(e) => setForm({ ...form, jabatan: e.target.value })}>
                    <option value='Ketua'>Ketua</option>
                    <option value='Sekretaris'>Sekretaris</option>
                    <option value='Bendahara'>Bendahara</option>
                    <option value='Kader'>Kader</option>
                    <option value='Bidan Desa'>Bidan Desa</option>
                  </select>
                </div>
                <div>
                  <label className='label'>No. HP</label>
                  <input
                    className={
                      'input ' +
                      (hpValid === false
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : hpValid === true
                          ? 'border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                          : '')
                    }
                    value={form.no_hp ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm({ ...form, no_hp: val });
                      if (errors.no_hp) setErrors((p) => { const n = { ...p }; delete n.no_hp; return n; });
                      const trimmed = val.trim();
                      if (trimmed === '') {
                        setHpValid(null);
                      } else if (trimmed.length < 10) {
                        setHpValid(false);
                      } else {
                        setHpValid(true);
                      }
                    }}
                  />
                  {errors.no_hp && (
                    <span className='text-xs text-red-600 mt-1 block'>{errors.no_hp}</span>
                  )}
                  {hpValid === false && !errors.no_hp && (
                    <span className='text-xs text-red-600 mt-1 block'>No HP kurang dari 10</span>
                  )}
                </div>
              </div>

              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div>
                  <label className='label'>Pos Tugas</label>
                  <input
                    className='input'
                    placeholder='Contoh: Pos 1'
                    value={form.pos_tugas ?? ""}
                    onChange={(e) => {
                      const nextPos = e.target.value;
                      setForm((prev) => {
                        const prevAuto = (prev.pos_tugas || "").trim().toLowerCase();
                        const shouldAuto =
                          !prev.username || prev.username.trim().toLowerCase() === prevAuto;
                        return {
                          ...prev,
                          pos_tugas: nextPos,
                          username: shouldAuto ? nextPos.trim().toLowerCase() : prev.username,
                        };
                      });
                    }}
                  />
                </div>
                <div>
                  <label className='label'>Username Login</label>
                  <input
                    className='input'
                    placeholder='Contoh: pos 1'
                    value={form.username ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div>
                  <label className='label'>
                    Password {editing?.id ? "(kosongkan bila tak diubah)" : "(opsional)"}
                  </label>
                  <input
                    className='input'
                    type='password'
                    value={form.password ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='label'>Status Aktif</label>
                  <select
                    className='input'
                    value={String(form.status_aktif ?? 1)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status_aktif: e.target.value === "1" ? 1 : 0,
                      })
                    }>
                    <option value='1'>Aktif</option>
                    <option value='0'>Nonaktif</option>
                  </select>
                </div>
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
