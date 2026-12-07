import { one, q } from "./db";

export async function getBkuFull(id) {
  const b = await one(
    `SELECT b.*, b.tanggal::text AS tgl, r.nama AS rekening_nama, r.blok, r.sppd, i.komponen, i.kegiatan_uraian, sd.nama AS sumber_nama
     FROM bku b LEFT JOIN ref_rekening r ON r.kode=b.rekening_kode LEFT JOIN rkas_item i ON i.id=b.rkas_item_id LEFT JOIN sumber_dana sd ON sd.id=b.sumber_dana_id
     WHERE b.id=$1`, [Number(id)]);
  if (!b) return null;
  b.rincian = await q("SELECT * FROM bku_rincian WHERE bku_id=$1 ORDER BY id", [b.id]);
  return b;
}
