import ExcelJS from "exceljs";
import { q } from "./db";
import { KEGIATAN_SMK } from "./constants";

// Pembaca unduhan Excel Rapor Pendidikan (Laporan Rapor + Rekomendasi Prioritas/Keseluruhan) dari Kemendikdasmen.

/** Teks sel dengan pergantian baris dipertahankan: baris pertama nama indikator, sisanya definisi. */
function teks(cell) {
  let v = cell.value;
  if (v && typeof v === "object") {
    if ("formula" in v || "sharedFormula" in v) v = v.result;
    if (v?.text !== undefined) v = v.text;
    if (v?.richText) v = v.richText.map((x) => x.text).join("");
  }
  return v === null || v === undefined || typeof v === "object" ? "" : String(v).replace(/[ \t\u00a0]+/g, " ").trim();
}
const baris1 = (s) => s.split("\n")[0].trim();
const kecil = (s) => baris1(s).toLowerCase();

/** Cari baris judul yang memuat semua kolom wajib; kolom dikenali dari judulnya, bukan posisinya. */
function cariKolom(ws, pola) {
  for (let h = 1; h <= Math.min(ws.rowCount, 25); h++) {
    const kolom = {};
    ws.getRow(h).eachCell((c, i) => {
      const t = kecil(teks(c));
      for (const [k, re] of Object.entries(pola)) if (!kolom[k] && re.test(t)) { kolom[k] = i; break; }
    });
    if (Object.keys(pola).every((k) => kolom[k])) return { h, kolom };
  }
  return null;
}

const KODE = /^[A-Z]\.\d+(\.\d+)*$/;
const capaian = (s) => (/^(baik|sedang|kurang)\b/i.exec(s)?.[1].toLowerCase() || (/tidak tersedia/i.test(s) ? "nihil" : ""));
const SKOR = /^(skor rapor|nilai capaian)/; // rapor 2023 memakai istilah "Nilai Capaian"
const LABEL = { sedang: "Sedang", kurang: "Kurang" };

/** Rapor 2021 ke bawah memakai skala 1–3 dan kode subindikator lain; skor setaranya ada di kolom "tahun sebelumnya" rapor 2022. */
const formatLama = (wb) => wb.worksheets.some((ws) => cariKolom(ws, { no: /^nomor indikator$/, skor: /^nilai sekolah anda$/ }));

function bacaLaporan(wb) {
  for (const ws of wb.worksheets) {
    const j = cariKolom(ws, { no: /^no\.?$/, indikator: /^indikator$/, capaian: /^(label )?capaian/, skor: SKOR });
    if (!j) continue;
    const { h, kolom } = j;
    const tahun = /(20\d\d)/.exec(teks(ws.getRow(h).getCell(kolom.skor)))?.[1] || "";
    let lalu = 0;
    ws.getRow(h).eachCell((c, i) => { if (i > kolom.skor && SKOR.test(kecil(teks(c)))) lalu = lalu || i; });
    let ubah = 0;
    ws.getRow(h).eachCell((c, i) => { if (/^perubahan/.test(kecil(teks(c)))) ubah = ubah || i; });
    const rows = [];
    for (let r = h + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r), kode = teks(row.getCell(kolom.no));
      if (!KODE.test(kode)) continue;
      const angka = (i) => { const s = i ? baris1(teks(row.getCell(i))) : ""; return /^\d/.test(s) ? s.slice(0, 20) : ""; };
      rows.push({ kode, nama: baris1(teks(row.getCell(kolom.indikator))), capaian: capaian(teks(row.getCell(kolom.capaian))), skor: angka(kolom.skor), skor_lalu: angka(lalu), beda: !!ubah && /instrumen.*berbeda/i.test(teks(row.getCell(ubah))) });
    }
    if (rows.length) return { rows, tahun, judul: teks(ws.getCell(1, 1)) };
  }
  return null;
}

function bacaRekomendasi(wb) {
  // Lembar prioritas didahulukan; rekomendasi keseluruhan hanya melengkapi indikator yang tidak ada di sana.
  const lembar = wb.worksheets.filter((w) => /rekom/i.test(w.name)).sort((a, b) => /priorit/i.test(b.name) - /priorit/i.test(a.name));
  const hasil = [];
  for (const ws of lembar) {
    const j = cariKolom(ws, { indikator: /^identifikasi/, akar: /^akar masalah/, benahi: /^kegiatan benahi/, arkas: /^kegiatan arkas/ });
    if (!j) continue;
    const sudah = new Set(hasil.map((x) => x.kode));
    for (let r = j.h + 1; r <= ws.rowCount; r++) {
      const sel = (i) => teks(ws.getRow(r).getCell(i));
      const kode = sel(j.kolom.indikator).split(/\s/)[0];
      if (!KODE.test(kode) || sudah.has(kode)) continue;
      hasil.push({
        kode, akar: baris1(sel(j.kolom.akar + 1)), benahi: sel(j.kolom.benahi).replace(/\s+/g, " "),
        kegiatan: sel(j.kolom.arkas).split("\n").filter((x) => /^\s*-/.test(x)).map((x) => x.replace(/^\s*-\s*/, "").trim()).filter(Boolean),
      });
    }
  }
  return hasil;
}

/** Semua rekomendasi per akar masalah, menurut kolom Lembar Kerja RKT. Yang ada di lembar prioritas ditandai. */
function bacaAnalisis(wb, ref) {
  const hasil = new Map();
  for (const ws of wb.worksheets.filter((w) => /rekom/i.test(w.name))) {
    const j = cariKolom(ws, { indikator: /^identifikasi/, akar: /^akar masalah/, benahi: /^kegiatan benahi/, inspirasi: /^inspirasi/, arkas: /^kegiatan arkas/ });
    if (!j) continue;
    const prioritas = /priorit/i.test(ws.name);
    for (let r = j.h + 1; r <= ws.rowCount; r++) {
      const sel = (i) => teks(ws.getRow(r).getCell(i));
      const kode = sel(j.kolom.indikator).split(/\s/)[0], akar = baris1(sel(j.kolom.akar + 1));
      if (!KODE.test(kode) || !akar) continue;
      const id = `${kode}|${akar.split(/\s/)[0]}`;
      const ada = hasil.get(id);
      if (ada) { ada.prioritas ||= prioritas; continue; }
      const kegiatan = sel(j.kolom.arkas).split("\n").filter((x) => /^\s*-/.test(x)).map((x) => cocokkanKegiatan(x.replace(/^\s*-\s*/, "").trim(), ref));
      hasil.set(id, {
        id, kode, akar, benahi: sel(j.kolom.benahi).replace(/\s+/g, " "), arkas: [...new Set(kegiatan.filter(Boolean))], prioritas,
        implementasi: baris1(sel(j.kolom.inspirasi)).replace(/^1\.\s*(Inspirasi 1\.\s*)?/, "").replace(/\s*Inspirasi benahi ini .*$/, ""),
      });
    }
  }
  return [...hasil.values()];
}

const kata = (s) => new Set(s.toLowerCase().replace(/orang tua/g, "orangtua").replace(/peserta didik|siswa/g, "murid").replace(/kesiswaan/g, "kemuridan").replace(/proyek/g, "projek").replace(/\bpraktek\b/g, "praktik")
  .replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !["dan", "atau", "untuk", "di", "dalam", "yang", "termasuk", "serta", "tentang", "smk", "smalb"].includes(w)));
const mirip = (a, b) => (2 * [...a].filter((x) => b.has(x)).length) / (a.size + b.size);

// Kegiatan khusus SMK tidak ada di referensi ARKAS 2027 SMA, jadi dipetakan ke kode SMK aplikasi (lib/constants.js).
const KHUSUS_SMK = [
  [/uji kompetensi keahlian|sertifikasi kejuruan/i, "SMK.J.01"], [/pemagangan.*industri/i, "SMK.J.02"], [/bengkel/i, "SMK.J.03"],
  [/kerja sama industri/i, "SMK.J.04"], [/bursa kerja|tracer study/i, "SMK.K.01"],
];

/** Kode kegiatan yang namanya (hampir) sama; kosong bila tidak yakin, supaya dipilih sendiri oleh pengguna. */
export function cocokkanKegiatan(nama, ref) {
  const smk = KHUSUS_SMK.find(([re]) => re.test(nama))?.[1];
  if (smk && ref.some((r) => r.kode === smk)) return smk;
  const a = kata(nama);
  let terbaik = null, nilai = 0;
  for (const r of ref) { const m = mirip(a, kata(r.uraian)); if (m > nilai) { nilai = m; terbaik = r; } }
  return nilai >= 0.8 ? terbaik.kode : "";
}

async function bukaLaporan(buffer) {
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer); } catch { throw new Error("File tidak bisa dibaca. Pastikan berformat .xlsx dan tidak dikunci kata sandi."); }
  const lap = bacaLaporan(wb);
  if (!lap && formatLama(wb)) throw Object.assign(new Error("Rapor 2021 masih memakai skala 1–3, jadi tidak perlu diunggah. Skor 2021 yang sudah disetarakan ikut terbaca dari rapor 2022."), { lewati: true });
  if (!lap) throw new Error("Lembar Laporan Rapor tidak ditemukan. Gunakan file Excel asli dari menu Unduh di Rapor Pendidikan.");
  return { wb, lap };
}

/** Skor semua indikator dan subindikator satu tahun rapor, untuk membandingkan tren. */
export async function bacaSkor(buffer) {
  const { lap } = await bukaLaporan(buffer);
  if (!lap.tahun) throw new Error("Tahun rapor tidak terbaca dari file ini.");
  return { tahun: Number(lap.tahun), rows: lap.rows };
}

/** Baca unduhan Rapor Pendidikan menjadi isi tahap 1. Melempar Error berpesan untuk pengguna. */
export async function bacaRapor(buffer) {
  const { wb, lap } = await bukaLaporan(buffer);
  const rekom = bacaRekomendasi(wb);
  const ref = await q("SELECT kode, uraian FROM ref_kegiatan");
  const semua = ref.length ? ref : KEGIATAN_SMK;

  const rows = lap.rows.filter((r) => /^[A-Z]\.\d+$/.test(r.kode)).map((r) => {
    const rek = rekom.filter((x) => x.kode === r.kode);
    const lemah = lap.rows.filter((x) => x.kode.startsWith(`${r.kode}.`) && LABEL[x.capaian]);
    const akar = new Map();
    for (const x of rek) if (x.akar) akar.set(x.akar.split(/\s/)[0], x.akar);
    for (const x of lemah) akar.set(x.kode, `${x.kode} ${x.nama}`);
    const label = (kode) => LABEL[lap.rows.find((x) => x.kode === kode)?.capaian];
    return {
      kode: r.kode, indikator: r.nama, capaian: r.capaian, skor: r.skor, skor_lalu: r.skor_lalu,
      akar: [...akar].map(([kode, nama]) => (label(kode) ? `${nama} (${label(kode)})` : nama)).join("; "),
      benahi: LABEL[r.capaian] ? rek.map((x) => x.benahi).filter(Boolean).join("\n") : "",
    };
  });
  if (!rows.length) throw new Error("Tidak ada indikator yang terbaca dari Laporan Rapor.");

  // Kegiatan yang sama sering disarankan untuk beberapa indikator: satukan supaya tidak dianggarkan dobel.
  const usulan = new Map();
  for (const x of rekom) for (const nama of x.kegiatan) {
    const kode = cocokkanKegiatan(nama, semua);
    const k = kode && !kode.startsWith("SMK.") ? kode : nama.toLowerCase(); // satu kode SMK menampung beberapa kegiatan berbeda
    const u = usulan.get(k) || { nama: nama.charAt(0).toUpperCase() + nama.slice(1), kegiatan_kode: kode, indikator: [] };
    if (!u.indikator.includes(x.kode)) u.indikator.push(x.kode);
    usulan.set(k, u);
  }
  const sub = lap.rows.filter((r) => /^[A-Z]\.\d+\.\d+$/.test(r.kode)).map((r) => ({ kode: r.kode, indikator: r.nama, capaian: r.capaian, skor: r.skor, skor_lalu: r.skor_lalu }));
  return { skor: lap.rows, sub, rekomendasi: bacaAnalisis(wb, semua), tahun_rapor: lap.tahun, judul: baris1(lap.judul), rows, usulan: [...usulan.values()] };
}
