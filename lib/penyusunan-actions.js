"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q } from "./db";
import { requireUser } from "./auth";
import { getTahunAktif } from "./tahun";
import { getTahapan, periksaKebutuhan } from "./penyusunan";
import { simpanBaris } from "./import-rkas";
import { bacaRapor, bacaSkor } from "./import-rapor";
import { ensureSchema } from "./setup";
import { KOMPONEN } from "./constants";
import { CAPAIAN, PRIORITAS, DASAR, UNSUR, JENIS_BERKAS } from "./tahapan";

const PENGISI = ["admin", "bendahara", "operator", "kepsek"];
const MAKS_BERKAS = 4 * 1024 * 1024; // batas body request Vercel ±4,5 MB

const S = (v, n = 500) => String(v ?? "").trim().slice(0, n);
const N = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
const P = (v, opsi, awal = "") => (Object.hasOwn(opsi, String(v)) ? String(v) : awal);
const T = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : "");
const daftar = (v) => { try { const x = JSON.parse(String(v || "[]")); return Array.isArray(x) ? x.slice(0, 500) : []; } catch { return []; } };

/** Isi tiap langkah dibersihkan di server; langkah lain tidak tersentuh saat satu langkah disimpan. */
const BACA = {
  rapor: (fd, rows, py) => ({
    rapor_data: {
      tanggal: T(fd.get("tanggal")), tahun_rapor: S(fd.get("tahun_rapor"), 10), catatan: S(fd.get("catatan"), 5000),
      sub: py.rapor_data?.sub, rekomendasi: py.rapor_data?.rekomendasi,
      usulan: py.rapor_data?.usulan || [], // dari unggahan Excel, tidak diubah lewat formulir
      rows: rows.map((r) => ({ kode: S(r.kode, 12), skor: S(r.skor, 20), skor_lalu: S(r.skor_lalu, 20), indikator: S(r.indikator, 200), capaian: P(r.capaian, CAPAIAN), akar: S(r.akar, 2000), benahi: S(r.benahi, 2000) })).filter((r) => r.indikator),
    },
  }),
  evaluasi: (fd, rows) => ({
    evaluasi_data: {
      tanggal: T(fd.get("tanggal")), tahun: N(fd.get("tahun")), kesimpulan: S(fd.get("kesimpulan"), 5000),
      rows: KOMPONEN.map((k) => { const r = rows.find((x) => x.kode === k.kode) || {}; return { kode: k.kode, anggaran: N(r.anggaran), realisasi: N(r.realisasi), catatan: S(r.catatan, 1000) }; }),
    },
  }),
  telaah: (fd, rows, py, t) => {
    const idRkt = new Set((t.rkt?.rows || []).map((k) => k.id));
    const dipakai = new Set();
    const idUnik = (v) => {
      let id = /^[a-z0-9]{6,24}$/.test(String(v)) ? v : "";
      while (!id || dipakai.has(id)) id = Math.random().toString(36).slice(2, 12).padEnd(8, "0");
      dipakai.add(id);
      return id;
    };
    return {
      telaah_data: {
        tanggal: T(fd.get("tanggal")), catatan: S(fd.get("catatan"), 5000), guru: Math.floor(N(fd.get("guru"))), murid: Math.floor(N(fd.get("murid"))), honor: fd.get("honor") === null ? null : Math.min(N(fd.get("honor")), 100), penerima: fd.get("penerima") === null ? null : Math.floor(N(fd.get("penerima"))),
        rows: rows.filter((r) => S(r.kebutuhan)).map((r) => ({
          id: idUnik(r.id), rkt_id: idRkt.has(r.rkt_id) ? r.rkt_id : "", kebutuhan: S(r.kebutuhan), spesifikasi: S(r.spesifikasi), usulan: S(r.usulan), alasan: S(r.alasan, 1000), dasar: P(r.dasar, DASAR, "rutin"), prioritas: P(r.prioritas, PRIORITAS, "sedang"),
          kegiatan_kode: S(r.kegiatan_kode, 40), rekening_kode: S(r.rekening_kode, 40), barang_id: S(r.barang_id, 80), volume: N(r.volume), satuan: S(r.satuan, 40), harga: N(r.harga),
          sumber_dana_id: N(r.sumber_dana_id) || null, bulan: Math.min(12, Math.floor(N(r.bulan))) || null, is_buku: !!r.is_buku,
          rutin: /^[a-z]+\d{0,2}$/.test(r.rutin || "") ? String(r.rutin).slice(0, 20) : "", diubah: !!r.diubah,
        })),
      },
    };
  },
  rapat: (fd, rows) => ({
    tanggal_rapat: T(fd.get("tanggal_rapat")), waktu_rapat: S(fd.get("waktu_rapat"), 40), tempat_rapat: S(fd.get("tempat_rapat"), 200), nomor_undangan: S(fd.get("nomor_undangan"), 100),
    hadirin: rows.map((r) => ({ nama: S(r.nama, 150), unsur: P(r.unsur, UNSUR, "warga"), jabatan: S(r.jabatan, 150) })).filter((r) => r.nama),
  }),
  notulen: (fd) => ({ notulis: S(fd.get("notulis"), 150), pembahasan: S(fd.get("pembahasan"), 20000), hasil: S(fd.get("hasil"), 20000) }),
};

export async function simpanTahap(fd) {
  await requireUser(PENGISI);
  const langkah = String(fd.get("langkah"));
  if (!Object.hasOwn(BACA, langkah)) redirect("/perencanaan/tahapan");
  const t = await getTahunAktif();
  // Tab lama yang masih terbuka setelah tahun aktif diganti tidak boleh menimpa tahun lain.
  if (Number(fd.get("tahun_id")) !== t.id) redirect(`/perencanaan/tahapan?langkah=${langkah}&err=tahun`);
  const isi = BACA[langkah](fd, daftar(fd.get("rows")), t.penyusunan || {}, t);
  await q("UPDATE tahun_anggaran SET penyusunan = COALESCE(penyusunan, '{}'::jsonb) || $2::jsonb WHERE id=$1", [t.id, JSON.stringify(isi)]);
  revalidatePath("/", "layout");
  redirect(`/perencanaan/tahapan?langkah=${langkah}&ok=1`);
}

/** Jenis file dibaca dari isinya, bukan dari nama atau tipe yang dikirim browser. */
function kenaliMime(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

export async function unggahBerkas(fd) {
  const me = await requireUser(PENGISI);
  const t = await getTahunAktif();
  if (Number(fd.get("tahun_id")) !== t.id) return { gagal: "Tahun anggaran aktif sudah berganti. Muat ulang halaman ini." };
  const jenis = P(fd.get("jenis"), JENIS_BERKAS);
  const f = fd.get("file");
  if (!jenis || !f || typeof f === "string" || !f.size) return { gagal: "Pilih file terlebih dahulu." };
  if (f.size > MAKS_BERKAS) return { gagal: "Ukuran file maksimal 4 MB." };
  const isi = Buffer.from(await f.arrayBuffer());
  const mime = kenaliMime(isi);
  if (!mime || (jenis === "foto" && mime === "application/pdf")) return { gagal: jenis === "foto" ? "Foto harus berupa JPG, PNG, atau WEBP." : "File harus berupa PDF, JPG, PNG, atau WEBP." };
  await q("INSERT INTO penyusunan_berkas (tahun_id, jenis, nama, keterangan, mime, ukuran, data, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [t.id, jenis, S(f.name, 200), S(fd.get("keterangan"), 300) || null, mime, f.size, isi.toString("base64"), me.id]);
  revalidatePath("/", "layout");
  return { ok: true };
}

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function bacaKiriman(fd, baca = bacaRapor) {
  const me = await requireUser(PENGISI);
  const t = await getTahunAktif();
  if (Number(fd.get("tahun_id")) !== t.id) return { gagal: "Tahun anggaran aktif sudah berganti. Muat ulang halaman ini." };
  const f = fd.get("file");
  if (!f || typeof f === "string" || !f.size) return { gagal: "Pilih file Excel Rapor Pendidikan terlebih dahulu." };
  if (f.size > MAKS_BERKAS) return { gagal: "Ukuran file maksimal 4 MB." };
  const isi = Buffer.from(await f.arrayBuffer());
  try { return { me, t, f, isi, r: await baca(isi) }; } catch (e) { return { gagal: e.message, lewati: !!e.lewati }; }
}

async function simpanSkor(tahun, nama, rows) {
  await ensureSchema();
  await q(`INSERT INTO rapor_riwayat (tahun, nama, rows) VALUES ($1,$2,$3::jsonb)
           ON CONFLICT (tahun) DO UPDATE SET nama=EXCLUDED.nama, rows=EXCLUDED.rows, updated_at=now()`, [tahun, S(nama, 200), JSON.stringify(rows)]);
}

/** Simpan skor rapor tahun lain sebagai pembanding tren. Dasar perencanaan tidak berubah. */
export async function simpanRiwayat(fd) {
  const { gagal, lewati, f, r } = await bacaKiriman(fd, bacaSkor);
  if (gagal) return { gagal, lewati };
  await simpanSkor(r.tahun, f.name, r.rows);
  revalidatePath("/", "layout");
  return { ok: true, tahun: r.tahun, jumlah: r.rows.length };
}

export async function hapusRiwayat(tahun) {
  await requireUser(PENGISI);
  await q("DELETE FROM rapor_riwayat WHERE tahun=$1", [Number(tahun)]);
  revalidatePath("/", "layout");
}

/** Pratinjau isi Excel rapor tanpa menyimpan apa pun. */
export async function periksaRapor(fd) {
  const { gagal, r } = await bacaKiriman(fd);
  if (gagal) return { gagal };
  const ind = Object.fromEntries(r.rows.map((x) => [x.kode, x]));
  return {
    judul: r.judul, tahun_rapor: r.tahun_rapor, indikator: r.rows.length, sub: r.sub.length, rekomendasi: r.rekomendasi.length,
    prioritas: r.rekomendasi.filter((x) => x.prioritas).map((x) => ({ id: x.id, indikator: `${x.kode} ${ind[x.kode]?.indikator || ""}`.trim(), skor: ind[x.kode]?.skor || "", akar: x.akar })),
  };
}

/** Unggah Excel Rapor Pendidikan: isi tahap 1 langsung terisi dan file aslinya disimpan sebagai bukti. */
export async function unggahRapor(fd) {
  const { gagal, me, t, f, isi, r } = await bacaKiriman(fd);
  if (gagal) return { gagal };
  const lama = t.penyusunan?.rapor_data || {};
  // Tanggal dan catatan tinjauan milik sekolah, tidak ada di file, jadi dipertahankan.
  const data = { tanggal: lama.tanggal || "", catatan: lama.catatan || "", tahun_rapor: r.tahun_rapor, rows: r.rows, usulan: r.usulan, sub: r.sub, rekomendasi: r.rekomendasi };
  await q("UPDATE tahun_anggaran SET penyusunan = COALESCE(penyusunan, '{}'::jsonb) || $2::jsonb WHERE id=$1", [t.id, JSON.stringify({ rapor_data: data })]);
  await q("INSERT INTO penyusunan_berkas (tahun_id, jenis, nama, keterangan, mime, ukuran, data, created_by) VALUES ($1,'rapor',$2,$3,$4,$5,$6,$7)",
    [t.id, S(f.name, 200), r.judul.slice(0, 200) || null, XLSX, f.size, isi.toString("base64"), me.id]);
  if (r.tahun_rapor) await simpanSkor(Number(r.tahun_rapor), f.name, r.skor);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function hapusBerkas(id) {
  await requireUser(PENGISI);
  const t = await getTahunAktif();
  await q("DELETE FROM penyusunan_berkas WHERE id=$1 AND tahun_id=$2", [Number(id), t.id]);
  revalidatePath("/", "layout");
}

/** Masukkan kebutuhan terpilih ke rincian RKAS. Diperiksa ulang di server; yang sudah masuk dilewati. */
export async function masukkanKeRkas(ids, tahunId) {
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  if (tahunId !== t.id) return { gagal: "Tahun anggaran aktif sudah berganti. Muat ulang halaman ini." };
  if (t.status_rkas !== "draft") return { gagal: "RKAS sedang diajukan/disahkan dan terkunci. Buat revisi untuk mengubah." };
  const { kebutuhan, masuk } = await getTahapan(t);
  const pilih = new Set(Array.isArray(ids) ? ids : []);
  const hasil = await periksaKebutuhan(kebutuhan.filter((k) => pilih.has(k.id) && !masuk[k.id]), t.id);
  let n = await simpanBaris(hasil, t.id);
  // Rincian yang persis sama sudah pernah diinput/diimpor: cukup dihubungkan agar tidak dobel.
  for (const { item: i } of hasil.filter((h) => h.status === "duplikat")) {
    n += (await q(
      `UPDATE rkas_item SET kebutuhan_id=$2 WHERE id = (SELECT id FROM rkas_item WHERE tahun_id=$1 AND kebutuhan_id IS NULL AND kak_id IS NULL
         AND kegiatan_kode=$3 AND rekening_kode=$4 AND lower(uraian)=lower($5) AND volume=$6 AND harga_satuan=$7 AND sumber_dana_id=$8 AND bulan=$9 ORDER BY id LIMIT 1) RETURNING id`,
      [t.id, i.kebutuhan_id, i.kegiatan_kode, i.rekening_kode, i.uraian, i.volume, i.harga_satuan, i.sumber_dana_id, i.bulan])).length;
  }
  if (!n) return { gagal: "Tidak ada kebutuhan yang dimasukkan. Periksa kelengkapan datanya." };
  revalidatePath("/", "layout");
  return { tersimpan: n };
}
