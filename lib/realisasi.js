import { q } from "./db";

/** Anggaran vs realisasi per rincian RKAS; filter opsional sampai tanggal / tahap. */
export async function realisasiItem(tahunId, { dari = null, sampai = null } = {}) {
  return q(
    `SELECT r.*, sd.nama AS sumber_nama, sd.kode AS sumber_kode, rr.nama AS rekening_nama,
       COALESCE((SELECT sum(b.nominal) FROM bku b WHERE b.rkas_item_id=r.id AND b.jenis='pengeluaran'
         AND ($2::date IS NULL OR b.tanggal >= $2::date) AND ($3::date IS NULL OR b.tanggal <= $3::date)),0) AS realisasi
     FROM rkas_item r LEFT JOIN sumber_dana sd ON sd.id=r.sumber_dana_id LEFT JOIN ref_rekening rr ON rr.kode=r.rekening_kode
     WHERE r.tahun_id=$1 ORDER BY r.komponen NULLS LAST, r.kegiatan_kode, r.id`,
    [tahunId, dari, sampai]
  );
}

export function rekapKomponen(items) {
  const m = {};
  for (const it of items) {
    const k = it.komponen || "-";
    const x = (m[k] ||= { anggaran: 0, realisasi: 0 });
    x.anggaran += Number(it.jumlah);
    x.realisasi += Number(it.realisasi);
  }
  return m;
}

export async function penerimaan(tahunId, sampai = null) {
  return q(
    `SELECT sd.id, sd.nama, sd.kode, sd.pagu, COALESCE(sum(b.nominal),0) AS diterima
     FROM sumber_dana sd LEFT JOIN bku b ON b.sumber_dana_id=sd.id AND b.jenis='penerimaan' AND ($2::date IS NULL OR b.tanggal <= $2::date)
     WHERE sd.tahun_id=$1 GROUP BY sd.id ORDER BY sd.id`, [tahunId, sampai]);
}
