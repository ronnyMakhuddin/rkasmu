// Aturan RKJM (4 tahun) dan RKT (1 tahun). Tanpa akses database, dipakai server & client.
import { CAPAIAN } from "./tahapan";

export const LAMA_RKJM = 4;
export const tahunRkjm = (awal) => Array.from({ length: LAMA_RKJM }, (_, i) => Number(awal) + i);

/** Skor rapor ("81,82%", "13,04") menjadi angka; null bila bukan angka. */
export function angkaSkor(v) {
  const s = String(v ?? "").replace("%", "").replace(",", ".").trim();
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}
export const tulisSkor = (n) => (Math.round(n * 100) / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** Target bertahap dengan kenaikan sama besar dari skor awal ke target akhir. */
export function bagiRata(awal, akhir) {
  const a = angkaSkor(awal), z = angkaSkor(akhir);
  if (a === null || z === null) return null;
  return tahunRkjm(0).map((i) => tulisSkor(a + ((z - a) * (i + 1)) / LAMA_RKJM));
}

/** Saran target: separuh jarak ke 100 dalam 4 tahun, jadi capaian yang jauh tertinggal naik lebih cepat. */
export function saranTarget(awal) {
  const a = angkaSkor(awal);
  return (a !== null && a <= 100 && bagiRata(awal, tulisSkor(a + (100 - a) / 2))) || Array(LAMA_RKJM).fill("");
}

const TINGKAT = ["kurang", "sedang", "baik"];
/** Indikator rapor dari capaian terendah; yang tidak punya capaian tidak bisa dijadikan prioritas. */
export const urutIndikator = (rows) => rows.filter((r) => TINGKAT.includes(r.capaian))
  .sort((a, b) => TINGKAT.indexOf(a.capaian) - TINGKAT.indexOf(b.capaian) || (angkaSkor(a.skor) ?? 101) - (angkaSkor(b.skor) ?? 101));

/** Program RKJM dari satu indikator rapor. Kalimatnya memakai akar masalah di rapor, tanpa menambah sebab lain. */
export function programDariRapor(r) {
  const akar = (r.akar || "").split("; ").map((x) => x.replace(/^[A-Z][\d.]+\s+/, "").replace(/\s*\((Sedang|Kurang)\)$/, "").trim()).filter(Boolean);
  const nama = r.indikator.charAt(0).toLowerCase() + r.indikator.slice(1);
  return {
    kode: r.kode || "", indikator: r.indikator, capaian: r.capaian, awal: r.skor || "", akar: r.akar || "", pj: "",
    program: `Peningkatan ${nama}${akar.length ? ` melalui perbaikan: ${[...new Set(akar)].slice(0, 3).join("; ")}` : ""}`,
    target: saranTarget(r.skor),
  };
}

export const kondisi = (p) => [CAPAIAN[p.capaian], p.awal && `skor ${p.awal}`].filter(Boolean).join(", ");
