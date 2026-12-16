




export type Balita = {
  id: number; 
  user_mobile_id?: number | null;
  nama: string; 
  nik: string; 
  jenisKelamin: "L" | "F";
  tglLahir: string; 
  namaIbu: string; 
  alamat: string;
  nama_orang_tua?: string;
};

export type Ibu = {
  id: number; 
  nama: string; 
  nik: string; 
  usia: number;
  status: "Hamil" | "Menyusui"; 
  alamat?: string;
  hpht?: string; 
  noHp: string;
};

export type Imunisasi = {
  id: number; 
  balitaId: number; 
  namaBalita: string;
  jenis: string; 
  tanggal: string; 
  petugas: string;
};

export type Pertumbuhan = {
  id: number; 
  balitaId: number; 
  namaBalita: string;
  tanggal: string; 
  berat: number; 
  tinggi: number; 
  lingkarKepala: number;
};

export type Jadwal = {
  id: number; 
  nama: string; 
  tanggal: string; 
  jam: string; 
  lokasi: string;
};

export type Key = "balita" | "ibu" | "imunisasi" | "pertumbuhan" | "jadwal";






export function load<T>(k: Key): T[] {
  return [] as T[];
}


export function save<T>(k: Key, data: T[]) {
  
}



export function uid() { 
  return Math.random().toString(36).slice(2, 10); 
}






export async function getBalitaOptions(): Promise<string[]> {
  try {
    const res = await fetch("/api/balita", { cache: "no-store" });
    if (!res.ok) return [];
    
    const dataBalita: Balita[] = await res.json();
    
    
    return dataBalita.map((b) => b.nama).filter(Boolean);
  } catch (error) {
    console.error("Gagal memuat opsi balita dari database XAMPP:", error);
    return [];
  }
}

export type Option = { label: string; value: number | string };


export async function getBalitaSelectOptions(): Promise<Option[]> {
  try {
    const res = await fetch("/api/balita", { cache: "no-store" });
    if (!res.ok) return [];
    const data: any[] = await res.json();
    return data
      .map((b) => ({ value: b.id, label: b.nama }))
      .filter((o) => o.value != null && o.label);
  } catch (error) {
    console.error("Gagal memuat opsi balita:", error);
    return [];
  }
}


export async function getJadwalSelectOptions(): Promise<{
  options: Option[];
  tanggalMap: Record<number, string>;
}> {
  try {
    const res = await fetch("/api/jadwal", { cache: "no-store" });
    if (!res.ok) return { options: [], tanggalMap: {} };
    const data: any[] = await res.json();
    const options: Option[] = [];
    const tanggalMap: Record<number, string> = {};
    data.forEach((j) => {
      if (j.id_jadwal == null) return;
      options.push({ value: j.id_jadwal, label: j.nama_kegiatan });
      if (j.tanggal) tanggalMap[Number(j.id_jadwal)] = j.tanggal;
    });
    return { options, tanggalMap };
  } catch (error) {
    console.error("Gagal memuat opsi jadwal:", error);
    return { options: [], tanggalMap: {} };
  }
}


export async function getPetugasSelectOptions(): Promise<Option[]> {
  try {
    const res = await fetch("/api/petugas", { cache: "no-store" });
    if (!res.ok) return [];
    const data: any[] = await res.json();
    return data
      .map((p) => ({ value: p.id, label: p.nama_lengkap }))
      .filter((o) => o.value != null && o.label);
  } catch (error) {
    console.error("Gagal memuat opsi petugas:", error);
    return [];
  }
}