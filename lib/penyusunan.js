import { q, one } from "./db";
import { ensureSchema } from "./setup";
import { statusTahapan, urutPrioritas } from "./tahapan";
import { periksaBaris } from "./import-rkas";
import { realisasiItem, rekapKomponen } from "./realisasi";

const SUMBER_BOSP = ["BOSP_REG", "BOS_KIN", "BOS_AFI"];

/** Status tahapan, daftar berkas (tanpa isi), dan kebutuhan beserta nilainya yang sudah ada di RKAS. */
export async function getTahapan(t) {
  await ensureSchema();
  const [berkas, item] = await Promise.all([
    q("SELECT id, jenis, nama, keterangan, mime, ukuran FROM penyusunan_berkas WHERE tahun_id=$1 ORDER BY id", [t.id]),
    q("SELECT kebutuhan_id, jumlah FROM rkas_item WHERE tahun_id=$1 AND kebutuhan_id IS NOT NULL", [t.id]),
  ]);
  const py = t.penyusunan || {};
  const tahap = statusTahapan(py, berkas);
  return {
    py, berkas, tahap, selesai: tahap.filter((x) => x.ok).length,
    kebutuhan: py.telaah_data?.rows || [],
    masuk: Object.fromEntries(item.map((i) => [i.kebutuhan_id, Number(i.jumlah)])),
  };
}

/** Anggaran & realisasi BOSP per komponen dari BKU aplikasi; null bila tahun itu tidak ada datanya. */
export async function realisasiBosp(tahun) {
  const t = await one("SELECT id FROM tahun_anggaran WHERE tahun=$1", [tahun]);
  if (!t) return null;
  const items = (await realisasiItem(t.id)).filter((i) => SUMBER_BOSP.includes(i.sumber_kode));
  return items.length ? rekapKomponen(items) : null;
}

/** Periksa kebutuhan dengan aturan yang sama seperti import RKAS (larangan, KAK, referensi). */
export async function periksaKebutuhan(rows, tahunId) {
  const urut = urutPrioritas(rows);
  const hasil = await periksaBaris(urut.map((r, i) => ({
    baris: i, kegiatan: r.kegiatan_kode, rekening: r.rekening_kode, barang: r.barang_id, uraian: r.kebutuhan, spesifikasi: r.spesifikasi, volume: r.volume, satuan: r.satuan,
    harga: r.harga, sumber: "", bulan: r.bulan || "", tahap: "", buku: r.is_buku ? "ya" : "", keterangan: r.alasan,
  })), tahunId, urut.map((r) => r.sumber_dana_id));
  return hasil.map((h, i) => ({ ...h, id: urut[i].id, prioritas: urut[i].prioritas, item: { ...h.item, kebutuhan_id: urut[i].id } }));
}
