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

/** Skor yang boleh dibandingkan dengan skor terakhir: dipotong di tahun instrumen penilaiannya berganti. */
export function sebanding(tren = []) {
  const isi = tren.map((x) => ({ ...x, nilai: angkaSkor(x.skor) })).filter((x) => x.nilai !== null);
  return isi.slice(Math.max(0, isi.findLastIndex((x) => x.beda)));
}

// Makin kecil makin baik: masa tunggu lulusan dalam bulan.
const TERBALIK = ["A.4.5"];

/** Ringkasan tren satu indikator: selisih dari tahun sebelumnya, membaik atau tidak, dan catatannya. */
export function ringkasTren(kode, tren = []) {
  const s = sebanding(tren), n = s.length, arah = TERBALIK.includes(kode) ? -1 : 1;
  if (n < 2) return { selisih: null, nada: 0, catatan: tren.length < 2 ? (n ? "Belum ada pembanding" : "") : s[0]?.beda ? "Instrumen penilaian berganti, tidak bisa dibandingkan dengan tahun sebelumnya" : "" };
  const beda = (i) => (s[i].nilai - s[i - 1].nilai) * arah;
  const selisih = s[n - 1].nilai - s[n - 2].nilai;
  let turun = 0;
  while (turun < n - 1 && beda(n - 1 - turun) < 0) turun++;
  const terbaik = s.reduce((a, x) => ((x.nilai - a.nilai) * arah > 0 ? x : a));
  const catatan = turun > 1 ? `Memburuk ${turun} tahun berturut-turut` : terbaik === s[n - 1] ? "Terbaik sejauh ini" : `Terbaik ${terbaik.tahun}: ${terbaik.skor}`;
  return { selisih, nada: Math.sign(beda(n - 1)), catatan };
}

/**
 * Saran target akhir: kembali ke skor tertinggi yang pernah dicapai atau menutup seperempat jarak ke 100, mana yang lebih tinggi.
 * Dibatasi separuh jarak ke 100 supaya lonjakan satu tahun tidak menjadi target yang mustahil.
 */
export function saranTarget(awal, tren = []) {
  const a = angkaSkor(awal);
  if (a === null || a > 100) return Array(LAMA_RKJM).fill("");
  const puncak = Math.max(a, ...sebanding(tren).map((x) => x.nilai));
  return bagiRata(awal, tulisSkor(Math.min(a + (100 - a) / 2, Math.max(puncak, a + (100 - a) / 4))));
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
    target: saranTarget(r.skor, r.tren),
  };
}

export const kondisi = (p) => [CAPAIAN[p.capaian], p.awal && `skor ${p.awal}`].filter(Boolean).join(", ");
