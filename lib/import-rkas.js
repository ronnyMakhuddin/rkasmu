import ExcelJS from "exceljs";
import { q } from "./db";
import { getSumberDana } from "./tahun";
import { cekLarangan, REK_PERBAIKAN } from "./aturan";
import { BULAN } from "./constants";

export const MAKS_BARIS = 2000;

// Kolom template. `alias` membuat judul kolom dari file lain (mis. ekspor ARKAS) ikut dikenali.
export const KOLOM = [
  { key: "kegiatan", judul: "Kode Kegiatan", wajib: true, lebar: 42, alias: ["kegiatan", "kode program", "kode kegiatan arkas"], petunjuk: "Pilih dari dropdown atau tulis kode kegiatan ARKAS, mis. 02.03.01." },
  { key: "rekening", judul: "Kode Rekening", wajib: true, lebar: 42, alias: ["rekening", "rekening belanja", "kode rekening belanja"], petunjuk: "Pilih dari dropdown atau tulis kode rekening. Boleh kosong bila ID Barang diisi." },
  { key: "barang", judul: "ID Barang", lebar: 26, alias: ["id barang arkas", "kode barang"], petunjuk: "Opsional. Salin dari lembar Ref Barang; rekening, uraian, dan satuan yang kosong akan terisi otomatis." },
  { key: "uraian", judul: "Uraian Belanja", wajib: true, lebar: 42, alias: ["uraian", "uraian kegiatan", "nama barang"], petunjuk: "Nama barang/jasa. Boleh kosong bila ID Barang diisi." },
  { key: "spesifikasi", judul: "Spesifikasi", lebar: 26, alias: ["spek"], petunjuk: "Opsional." },
  { key: "volume", judul: "Volume", wajib: true, lebar: 10, alias: ["vol", "jumlah barang"], petunjuk: "Angka lebih dari 0." },
  { key: "satuan", judul: "Satuan", lebar: 12, alias: [], petunjuk: "Mis. Rim, Buah, Orang/Bulan." },
  { key: "harga", judul: "Harga Satuan", wajib: true, lebar: 16, alias: ["harga satuan rp", "harga", "tarif harga", "tarif"], petunjuk: "Rupiah, angka lebih dari 0. Akan diberi peringatan bila melebihi harga maksimal referensi." },
  { key: "jumlah", judul: "Jumlah", lebar: 18, alias: [], petunjuk: "Terhitung otomatis (volume × harga), tidak perlu diisi." },
  { key: "sumber", judul: "Sumber Dana", lebar: 24, alias: ["sumber"], petunjuk: "Pilih dari dropdown. Boleh kosong bila hanya ada satu sumber dana." },
  { key: "bulan", judul: "Bulan", wajib: true, lebar: 13, alias: ["bulan rencana"], petunjuk: "Nama bulan atau angka 1–12." },
  { key: "tahap", judul: "Tahap", lebar: 8, alias: [], petunjuk: "1 atau 2. Bila kosong: Januari–Juni = tahap 1, Juli–Desember = tahap 2." },
  { key: "buku", judul: "Buku Perpustakaan", lebar: 14, alias: ["buku", "pengadaan buku"], petunjuk: "Isi Ya bila termasuk pengadaan buku (hitungan minimal 10%)." },
  { key: "keterangan", judul: "Keterangan", lebar: 26, alias: ["ket"], petunjuk: "Opsional." },
];

const rapi = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const kunci = (s) => rapi(s).toLowerCase();
const normJudul = (s) => kunci(s).replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
const JUDUL = new Map(KOLOM.flatMap((k) => [k.judul, ...k.alias].map((a) => [normJudul(a), k.key])));

/** Nilai sel ExcelJS (rumus, rich text, hyperlink) menjadi nilai biasa. */
function nilai(cell) {
  let v = cell.value;
  if (v && typeof v === "object" && !(v instanceof Date)) {
    if ("formula" in v || "sharedFormula" in v) v = v.result;
    else if (v.richText) v = v.richText.map((x) => x.text).join("");
    else if ("text" in v) v = v.text?.richText ? v.text.richText.map((x) => x.text).join("") : v.text;
  }
  if (v && typeof v === "object" && v.error) return v.error;
  return typeof v === "string" ? rapi(v) : v ?? "";
}

/** Angka dari sel; teks dibaca dengan format Indonesia (1.250.000,50). NaN bila bukan angka. */
export function bacaAngka(v) {
  if (typeof v === "number") return v;
  if (typeof v !== "string") return NaN;
  let s = v.replace(/^rp\.?/i, "").replace(/\s/g, "").replace(/,-$/, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{3}){2,}(\.\d+)?$/.test(s) || /^\d{1,3},\d{3}\.\d+$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

function bacaBulan(v) {
  if (v instanceof Date) return v.getUTCMonth() + 1;
  const n = bacaAngka(v);
  if (Number.isInteger(n)) return n >= 1 && n <= 12 ? n : null;
  const s = kunci(v);
  if (s.length < 3) return null;
  const i = BULAN.findIndex((b) => b.toLowerCase().startsWith(s) || (s === "agt" && b === "Agustus") || (s === "nop" && b === "November"));
  return i < 0 ? null : i + 1;
}

// "02.03.01. Penyusunan Kurikulum" → "02.03.01"
const kodeAwal = (v) => String(v ?? "").trim().split(/\s/)[0].replace(/\.+$/, "").toUpperCase();

/** Baca workbook menjadi baris mentah. Melempar Error berpesan untuk pengguna bila format tidak dikenali. */
export async function bacaWorkbook(buffer) {
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer); } catch { throw new Error("File tidak bisa dibaca. Pastikan berformat .xlsx dan tidak dikunci kata sandi."); }
  const sheets = [...wb.worksheets].sort((a, b) => (kunci(b.name) === "rkas") - (kunci(a.name) === "rkas"));
  for (const ws of sheets) {
    for (let h = 1; h <= Math.min(ws.rowCount, 25); h++) {
      const kolom = {};
      ws.getRow(h).eachCell((c, i) => {
        const key = JUDUL.get(normJudul(nilai(c)));
        if (key && !kolom[key]) kolom[key] = i;
      });
      if (!["uraian", "volume", "harga"].every((k) => kolom[k])) continue;
      const kurang = KOLOM.filter((k) => k.wajib && !kolom[k.key]).map((k) => k.judul);
      if (kurang.length) throw new Error(`Kolom ${kurang.join(", ")} tidak ditemukan di lembar "${ws.name}". Gunakan template dari aplikasi.`);
      const rows = [];
      for (let r = h + 1; r <= ws.rowCount; r++) {
        const row = ws.getRow(r);
        const d = Object.fromEntries(Object.entries(kolom).map(([k, i]) => [k, nilai(row.getCell(i))]));
        if (Object.entries(d).every(([k, v]) => k === "jumlah" || v === "")) continue;
        rows.push({ baris: r, ...d });
        if (rows.length > MAKS_BARIS) throw new Error(`Terlalu banyak baris. Maksimal ${MAKS_BARIS.toLocaleString("id-ID")} baris per file.`);
      }
      if (!rows.length) throw new Error(`Lembar "${ws.name}" belum berisi rincian belanja.`);
      return rows;
    }
  }
  throw new Error("Judul kolom RKAS tidak ditemukan. Gunakan template dari aplikasi dan jangan mengubah baris judulnya.");
}

const sidik = (x) => JSON.stringify([
  x.kegiatan_kode, x.rekening_kode, kunci(x.uraian), kunci(x.spesifikasi), kunci(x.satuan), Number(x.volume), Number(x.harga_satuan), Number(x.sumber_dana_id), Number(x.bulan), Number(x.tahap),
]);

/**
 * Periksa baris mentah terhadap referensi & aturan. Status tiap baris: ok | duplikat | error.
 * `idSumber` (opsional, sejajar dengan rows) menentukan sumber dana lewat id, bukan nama.
 */
export async function periksaBaris(rows, tahunId, idSumber = null) {
  const idBarang = [...new Set(rows.map((r) => rapi(r.barang)).filter(Boolean))];
  const namaBarang = [...new Set(rows.map((r) => kunci(r.uraian)).filter(Boolean))];
  const [kegiatan, rekening, sumber, barang, ada] = await Promise.all([
    q("SELECT kode, uraian, komponen FROM ref_kegiatan"),
    q("SELECT kode, nama FROM ref_rekening"),
    getSumberDana(tahunId),
    q("SELECT id, kode_rekening, nama, satuan, harga_maks FROM ref_barang WHERE id = ANY($1::text[]) OR lower(nama) = ANY($2::text[])", [idBarang, namaBarang]),
    q("SELECT * FROM rkas_item WHERE tahun_id=$1", [tahunId]),
  ]);
  const petaKeg = new Map(kegiatan.map((k) => [kodeAwal(k.kode), k]));
  const petaRek = new Map(rekening.map((r) => [kodeAwal(r.kode), r]));
  const petaBrg = new Map(barang.map((b) => [b.id, b]));
  const petaNama = new Map(barang.map((b) => [`${b.kode_rekening}|${kunci(b.nama)}`, b]));
  // Jumlah kemunculan, supaya baris kembar yang memang disengaja tetap terhitung benar.
  const sudahAda = new Map();
  for (const x of ada) { const s = sidik(x); sudahAda.set(s, (sudahAda.get(s) || 0) + 1); }
  const diFile = new Map();

  return rows.map((r, no) => {
    const error = [], peringatan = [];
    let brg = null;
    if (rapi(r.barang)) {
      brg = petaBrg.get(rapi(r.barang));
      if (!brg) error.push(`ID Barang "${rapi(r.barang)}" tidak ada di referensi`);
    }
    const keg = petaKeg.get(kodeAwal(r.kegiatan));
    if (!keg) error.push(rapi(r.kegiatan) ? `Kode kegiatan "${kodeAwal(r.kegiatan)}" tidak ada di referensi` : "Kode kegiatan kosong");
    const kodeRek = rapi(r.rekening) || brg?.kode_rekening || "";
    const rek = petaRek.get(kodeAwal(kodeRek));
    if (!rek) error.push(kodeRek ? `Kode rekening "${kodeAwal(kodeRek)}" tidak ada di referensi` : "Kode rekening kosong");
    else if (REK_PERBAIKAN.includes(rek.kode)) error.push("Bahan bangunan & upah tukang diisi lewat menu KAK Perbaikan Bangunan");
    if (brg && rek && brg.kode_rekening !== rek.kode) peringatan.push(`Rekening berbeda dari referensi barang (${brg.kode_rekening})`);

    const uraian = rapi(r.uraian) || brg?.nama || "";
    if (!uraian) error.push("Uraian belanja kosong");
    const larang = cekLarangan(uraian, rek?.nama);
    if (larang) error.push(`${larang} tidak boleh dianggarkan`);
    if (!brg && rek) brg = petaNama.get(`${rek.kode}|${kunci(uraian)}`) || null;

    const volume = bacaAngka(r.volume);
    if (!(volume > 0)) error.push("Volume harus angka lebih dari 0");
    const harga = bacaAngka(r.harga);
    if (!(harga > 0)) error.push("Harga satuan harus angka lebih dari 0");
    const maks = Number(brg?.harga_maks || 0);
    if (maks > 0 && harga > maks) peringatan.push(`Melebihi harga maksimal Rp ${maks.toLocaleString("id-ID")}`);

    const nmSumber = kunci(r.sumber);
    const cocok = sumber.filter((s) => kunci(s.nama) === nmSumber || kunci(s.kode) === nmSumber);
    const sd = idSumber?.[no] ? sumber.find((s) => s.id === Number(idSumber[no])) : nmSumber ? (cocok.length === 1 ? cocok[0] : null) : sumber.length === 1 ? sumber[0] : null;
    if (!sd) error.push(!nmSumber ? "Sumber dana kosong" : cocok.length ? `Sumber dana "${rapi(r.sumber)}" ada lebih dari satu di Pagu` : `Sumber dana "${rapi(r.sumber)}" belum ada di menu Pagu & Sumber Dana`);

    const bulan = bacaBulan(r.bulan);
    if (!bulan) error.push("Bulan harus nama bulan atau angka 1–12");
    let tahap = bulan > 6 ? 2 : 1;
    if (rapi(r.tahap)) {
      const t = { 1: 1, 2: 2, i: 1, ii: 2 }[kunci(r.tahap).replace(/^tahap /, "")];
      if (t) tahap = t; else error.push("Tahap harus 1 atau 2");
    }

    const item = {
      sumber_dana_id: sd?.id ?? null, sumber_nama: sd?.nama || "", kegiatan_kode: keg?.kode || rapi(r.kegiatan), kegiatan_uraian: keg?.uraian || "", komponen: keg?.komponen || null,
      rekening_kode: rek?.kode || kodeRek, barang_id: brg?.id || null, uraian, spesifikasi: rapi(r.spesifikasi), satuan: rapi(r.satuan) || brg?.satuan || "",
      volume: Number.isFinite(volume) ? volume : 0, harga_satuan: Number.isFinite(harga) ? harga : 0, harga_maks: maks, tahap, bulan,
      is_buku: /^(ya|y|true|1|v|x|✓)$/i.test(rapi(r.buku)), keterangan: rapi(r.keterangan),
    };
    let status = error.length ? "error" : "ok";
    if (status === "ok") {
      const s = sidik(item);
      const ke = (diFile.get(s) || 0) + 1;
      diFile.set(s, ke);
      if (ke <= (sudahAda.get(s) || 0)) { status = "duplikat"; peringatan.push("Sudah ada di RKAS, dilewati"); }
      else if (ke > 1) peringatan.push("Sama persis dengan baris lain di file ini");
    }
    return { baris: r.baris, status, error, peringatan, item };
  });
}

/**
 * Simpan semua baris berstatus ok dalam satu perintah INSERT (semua masuk atau tidak sama sekali).
 * RKAS yang keburu diajukan/disahkan tidak ikut berubah. Mengembalikan jumlah baris tersimpan.
 */
export async function simpanBaris(hasil, tahunId) {
  const it = hasil.filter((h) => h.status === "ok").map((h) => h.item);
  if (!it.length) return 0;
  const k = (f) => it.map((x) => x[f]);
  const kn = (f) => it.map((x) => x[f] || null);
  const r = await q(
    `INSERT INTO rkas_item (tahun_id, sumber_dana_id, kegiatan_kode, kegiatan_uraian, komponen, rekening_kode, barang_id, uraian, spesifikasi, satuan, volume, harga_satuan, harga_maks, tahap, bulan, is_buku, keterangan, kebutuhan_id)
     SELECT t.id, u.sd, u.kk, u.ku, u.kp, u.rk, u.bi, u.ur, u.sp, u.st, u.vo, u.hs, u.hm, u.th, u.bl, u.bk, u.kt, u.kb
     FROM tahun_anggaran t, unnest($2::int[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[], $9::text[], $10::text[], $11::numeric[], $12::numeric[], $13::numeric[], $14::int[], $15::int[], $16::bool[], $17::text[], $18::text[])
       WITH ORDINALITY AS u(sd, kk, ku, kp, rk, bi, ur, sp, st, vo, hs, hm, th, bl, bk, kt, kb, no)
     WHERE t.id = $1 AND t.status_rkas = 'draft' ORDER BY u.no
     ON CONFLICT (tahun_id, kebutuhan_id) WHERE kebutuhan_id IS NOT NULL DO NOTHING RETURNING id`,
    [tahunId, k("sumber_dana_id"), k("kegiatan_kode"), k("kegiatan_uraian"), k("komponen"), k("rekening_kode"), k("barang_id"), k("uraian"), kn("spesifikasi"), kn("satuan"),
      k("volume"), k("harga_satuan"), k("harga_maks"), k("tahap"), k("bulan"), k("is_buku"), kn("keterangan"), kn("kebutuhan_id")]
  );
  return r.length;
}
