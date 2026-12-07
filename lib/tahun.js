import { one, q } from "./db";

export async function getTahunAktif() {
  let t = await one("SELECT * FROM tahun_anggaran WHERE aktif ORDER BY tahun DESC LIMIT 1");
  if (!t) t = await one("SELECT * FROM tahun_anggaran ORDER BY tahun DESC LIMIT 1");
  if (!t) {
    const y = new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0);
    t = await one("INSERT INTO tahun_anggaran (tahun, aktif) VALUES ($1, true) ON CONFLICT (tahun) DO UPDATE SET aktif = true RETURNING *", [y]);
  }
  return t;
}

export async function getSekolah() {
  return (await one("SELECT * FROM sekolah WHERE id = 1")) || {};
}

export async function getSumberDana(tahunId) {
  return q("SELECT * FROM sumber_dana WHERE tahun_id = $1 ORDER BY id", [tahunId]);
}

/** URL logo sekolah (null bila belum diunggah); versi dari updated_at agar cache segar. */
export function logoSrc(s) {
  return s?.logo_url ? `/api/logo?v=${new Date(s.updated_at || 0).getTime()}` : null;
}
