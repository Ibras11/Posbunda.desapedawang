import pool from "@/lib/db";

export type StatusGiziBalita =
  | "Normal"
  | "Resiko"
  | "Stunting"
  | "Belum Ada Data";

export async function calculateStatusGiziBalita({
  tanggalLahir,
  jenisKelamin,
  tanggalUkur,
  tinggi,
}: {
  tanggalLahir: string | Date;
  jenisKelamin: string;
  tanggalUkur: string | Date;
  tinggi: number;
}): Promise<StatusGiziBalita> {
  if (!tanggalLahir || !tanggalUkur || !Number.isFinite(tinggi) || tinggi <= 0) {
    return "Belum Ada Data";
  }

  const birth = new Date(tanggalLahir);
  const measure = new Date(tanggalUkur);
  if (isNaN(birth.getTime()) || isNaN(measure.getTime())) {
    return "Belum Ada Data";
  }

  const isGirl = /^(f|p|perempuan|female|wanita)$/i.test(jenisKelamin);
  const [rows] = await pool.query<any[]>(
    `SELECT usia_bulan_mulai, nilai_sd_m2 FROM pengaturan_stunting
     WHERE jenis_kelamin = ? ORDER BY usia_bulan_mulai ASC`,
    [isGirl ? "P" : "L"],
  );
  if (!rows.length) return "Belum Ada Data";

  let ageMonths =
    (measure.getFullYear() - birth.getFullYear()) * 12 +
    (measure.getMonth() - birth.getMonth());
  if (measure.getDate() < birth.getDate()) ageMonths -= 1;
  ageMonths = Math.max(ageMonths, 0);

  let threshold = Number(rows[0].nilai_sd_m2) || 0;
  for (const row of rows) {
    if (ageMonths >= Number(row.usia_bulan_mulai)) {
      threshold = Number(row.nilai_sd_m2) || threshold;
    } else {
      break;
    }
  }

  if (tinggi < threshold) return "Stunting";
  if (tinggi < threshold + 3.4) return "Resiko";
  return "Normal";
}
