import { one, q } from "./db";
import { ensureSchema } from "./setup";
import { getTahapan } from "./penyusunan";
import { biaya } from "./tahapan";
import { bacaRapor } from "./import-rapor";
import { LAMA_RKJM } from "./rencana";

/** Rapor beserta subindikator dan rekomendasinya. Rapor yang diunggah sebelum fitur ini ada dibaca ulang dari berkas tersimpan. */
export async function getAnalisis(t) {
  await ensureSchema();
  const rapor = t.penyusunan?.rapor_data || {};
  if (rapor.rekomendasi || !rapor.rows?.length) return rapor;
  const b = await one("SELECT data FROM penyusunan_berkas WHERE tahun_id=$1 AND jenis='rapor' AND mime LIKE '%spreadsheetml%' ORDER BY id DESC LIMIT 1", [t.id]);
  if (!b) return rapor;
  try {
    const { sub, rekomendasi } = await bacaRapor(Buffer.from(b.data, "base64"));
    await q("UPDATE tahun_anggaran SET penyusunan = jsonb_set(penyusunan, '{rapor_data}', penyusunan->'rapor_data' || $2::jsonb) WHERE id=$1", [t.id, JSON.stringify({ sub, rekomendasi })]);
    return { ...rapor, sub, rekomendasi };
  } catch (e) {
    console.error("Gagal membaca ulang berkas rapor:", e.message);
    return rapor;
  }
}

/** RKJM yang periodenya mencakup tahun ini; null bila belum disusun. */
export async function getRkjm(tahun) {
  await ensureSchema();
  return one("SELECT *, tanggal::text AS tanggal FROM rkjm WHERE $1::int BETWEEN tahun_awal AND tahun_awal + $2::int ORDER BY tahun_awal DESC LIMIT 1", [tahun, LAMA_RKJM - 1]);
}

/**
 * RKJM beserta kegiatan RKT tahun ini per program. Target dan akar masalah selalu dibaca dari RKJM,
 * sedangkan nilai anggaran dibaca dari telaah kebutuhan dan RKAS.
 */
export async function getRencana(t) {
  const [rkjm, { kebutuhan, masuk }] = await Promise.all([getRkjm(t.tahun), getTahapan(t)]);
  const nilai = {};
  for (const k of kebutuhan) {
    if (!k.rkt_id) continue;
    const n = (nilai[k.rkt_id] ||= { telaah: 0, rkas: 0 });
    n.telaah += biaya(k); n.rkas += masuk[k.id] || 0;
  }
  const rows = (t.rkt?.rows || []).map((k) => ({ ...k, telaah: 0, rkas: 0, ...nilai[k.id] }));
  const ke = rkjm ? t.tahun - rkjm.tahun_awal : 0;
  const program = (rkjm?.program || []).map((p) => ({ ...p, sasaran: p.target[ke] || "" }));
  const ada = new Set(program.map((p) => p.id));
  // Program yang dihapus dari RKJM tidak boleh ikut menghilangkan kegiatan RKT-nya.
  const lepas = rows.filter((k) => !ada.has(k.program_id));
  const kelompok = program.map((p) => ({ ...p, kegiatan: rows.filter((k) => k.program_id === p.id) }));
  if (lepas.length) kelompok.push({ id: "", kode: "", indikator: "Di luar RKJM", program: "Kegiatan yang tidak terkait program RKJM", capaian: "", awal: "", akar: "", pj: "", sasaran: "", kegiatan: lepas });
  return { rkjm, rkt: t.rkt || {}, kelompok };
}
