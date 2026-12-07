import { q } from "./db";
import { SPJ_DOKUMEN } from "./constants";

/** Konteks transaksi untuk menentukan dokumen SPJ wajib. */
export function spjKonteks(b) {
  const nama = (b.rekening_nama || "").toLowerCase();
  return {
    blok: b.blok,
    media: b.media,
    komponen: b.komponen,
    pajak: Number(b.ppn || 0) + Number(b.pph21 || 0) + Number(b.pph22 || 0) + Number(b.pph23 || 0) + Number(b.pph4 || 0),
    honor: /honor|upah|narasumber|jasa tenaga|insentif/.test(nama) || b.komponen === "l",
    kegiatan: /makan|minum|konsumsi|rapat|narasumber|perlengkapan peserta/.test(nama),
    sppd: !!b.sppd || /perjalanan dinas/.test(nama),
  };
}

export function spjStatus(b) {
  const ctx = spjKonteks(b);
  const spj = b.spj || {};
  const wajib = SPJ_DOKUMEN.filter((d) => d.wajib(ctx));
  const lengkap = wajib.filter((d) => spj[d.key]).length;
  return { wajib, lengkap, total: wajib.length, persen: wajib.length ? Math.round((lengkap / wajib.length) * 100) : 100, verifikasi: !!spj._verifikasi };
}

export async function daftarSpj(tahunId) {
  const rows = await q(
    `SELECT b.*, b.tanggal::text AS tgl, r.nama AS rekening_nama, r.blok, r.sppd, i.komponen
     FROM bku b LEFT JOIN ref_rekening r ON r.kode=b.rekening_kode LEFT JOIN rkas_item i ON i.id=b.rkas_item_id
     WHERE b.tahun_id=$1 AND b.jenis='pengeluaran' ORDER BY b.tanggal, b.id`, [tahunId]);
  return rows.map((r) => ({ ...r, st: spjStatus(r) }));
}

