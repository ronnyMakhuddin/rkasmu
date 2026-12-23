"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one } from "./db";
import { requireUser } from "./auth";
import { getTahunAktif } from "./tahun";
import { denganTren, getAnalisis, getRkjm } from "./rencana-data";
import { LAMA_RKJM, programDariRapor } from "./rencana";
import { CAPAIAN } from "./tahapan";

const PENGISI = ["admin", "bendahara", "operator", "kepsek"];
const S = (v, n = 500) => String(v ?? "").trim().slice(0, n);
const T = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : "");
const bulan = (v) => { const n = Math.floor(Number(v)); return n >= 1 && n <= 12 ? n : null; };

function daftar(fd) {
  let x = [];
  try { x = JSON.parse(String(fd.get("rows") || "[]")); } catch {}
  const dipakai = new Set();
  return (Array.isArray(x) ? x.slice(0, 300) : []).map((r) => {
    let id = /^[a-z0-9]{6,24}$/.test(String(r?.id)) ? r.id : "";
    while (!id || dipakai.has(id)) id = Math.random().toString(36).slice(2, 12).padEnd(8, "0");
    dipakai.add(id);
    return { ...r, id };
  });
}

/** Tab lama yang masih terbuka setelah tahun aktif diganti tidak boleh menimpa tahun lain. */
async function tahunForm(fd, hal) {
  await requireUser(PENGISI);
  const t = await getTahunAktif();
  if (Number(fd.get("tahun_id")) !== t.id) redirect(`${hal}?err=tahun`);
  return t;
}

export async function simpanRkjm(fd) {
  const hal = "/perencanaan/rkjm";
  const t = await tahunForm(fd, hal);
  const lama = await getRkjm(t.tahun);
  const awal = Number(fd.get("tahun_awal"));
  if (!Number.isInteger(awal) || t.tahun < awal || t.tahun >= awal + LAMA_RKJM) redirect(`${hal}?err=periode`);
  const bentrok = await one("SELECT id FROM rkjm WHERE id <> $1 AND abs(tahun_awal - $2::int) < $3 LIMIT 1", [lama?.id || 0, awal, LAMA_RKJM]);
  if (bentrok) redirect(`${hal}?err=bentrok`);
  const program = daftar(fd).filter((r) => S(r.indikator) || S(r.program)).map((r) => ({
    id: r.id, kode: S(r.kode, 12), indikator: S(r.indikator, 200), capaian: Object.hasOwn(CAPAIAN, String(r.capaian)) ? r.capaian : "", awal: S(r.awal, 60), akar: S(r.akar, 2000),
    program: S(r.program, 1000), pj: S(r.pj, 150), target: Array.from({ length: LAMA_RKJM }, (_, i) => S(r.target?.[i], 60)),
  }));
  const isi = [awal, S(fd.get("visi"), 3000), S(fd.get("misi"), 5000), S(fd.get("tujuan"), 5000), T(fd.get("tanggal")) || null, S(fd.get("tahun_rapor"), 10), JSON.stringify(program)];
  if (lama) await q("UPDATE rkjm SET tahun_awal=$1, visi=$2, misi=$3, tujuan=$4, tanggal=$5, tahun_rapor=$6, program=$7::jsonb, updated_at=now() WHERE id=$8", [...isi, lama.id]);
  else await q("INSERT INTO rkjm (tahun_awal, visi, misi, tujuan, tanggal, tahun_rapor, program) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)", isi);
  revalidatePath("/", "layout");
  redirect(`${hal}?ok=1`);
}

export async function simpanRkt(fd) {
  const hal = "/perencanaan/rkt";
  const t = await tahunForm(fd, hal);
  const rows = daftar(fd).filter((r) => S(r.kegiatan)).map((r) => ({
    id: r.id, program_id: S(r.program_id, 24), rekom_id: S(r.rekom_id, 40), akar: S(r.akar, 1000), kegiatan: S(r.kegiatan, 2000), kegiatan_kode: S(r.kegiatan_kode, 40), penjelasan: S(r.penjelasan, 2000), biaya: !!r.biaya,
    pj: S(r.pj, 150), mulai: bulan(r.mulai), selesai: bulan(r.selesai),
  }));
  await q("UPDATE tahun_anggaran SET rkt=$2::jsonb WHERE id=$1", [t.id, JSON.stringify({ tanggal: T(fd.get("tanggal")), catatan: S(fd.get("catatan"), 5000), rows })]);
  revalidatePath("/", "layout");
  redirect(`${hal}?ok=1`);
}

/**
 * Rekomendasi rapor terpilih menjadi kegiatan RKT; indikatornya otomatis menjadi program RKJM bila belum ada.
 * `kode` berisi indikator yang hanya dimasukkan ke RKJM karena rapor tidak memberi rekomendasi untuknya.
 */
export async function tambahDariAnalisis(ids, kode, tahunId) {
  await requireUser(PENGISI);
  const t = await getTahunAktif();
  if (tahunId !== t.id) return { gagal: "Tahun anggaran aktif sudah berganti. Muat ulang halaman ini." };
  const rapor = await denganTren(await getAnalisis(t));
  const lama = t.rkt?.rows || [];
  const pilih = (rapor.rekomendasi || []).filter((r) => Array.isArray(ids) && ids.includes(r.id) && !lama.some((k) => k.rekom_id === r.id));
  const perlu = new Set([...pilih.map((r) => r.kode), ...(Array.isArray(kode) ? kode : [])]);
  const rkjm = await getRkjm(t.tahun);
  const program = [...(rkjm?.program || [])];
  const id = () => Math.random().toString(36).slice(2, 12).padEnd(8, "0");
  const baru = (rapor.rows || []).filter((r) => perlu.has(r.kode) && !program.some((p) => p.kode === r.kode)).map((r) => ({ ...programDariRapor(r), id: id() }));
  program.push(...baru);
  const rows = pilih.flatMap((r) => {
    const p = program.find((x) => x.kode === r.kode);
    return p ? [{ id: id(), program_id: p.id, rekom_id: r.id, akar: r.akar, kegiatan: r.benahi, kegiatan_kode: "", penjelasan: r.implementasi, biaya: r.arkas.length > 0, pj: p.pj, mulai: null, selesai: null }] : [];
  });
  if (!rows.length && !baru.length) return { gagal: "Tidak ada yang ditambahkan. Pilihan ini sudah ada di RKJM atau RKT." };
  if (baru.length) {
    if (rkjm) await q("UPDATE rkjm SET program=$2::jsonb, updated_at=now() WHERE id=$1", [rkjm.id, JSON.stringify(program)]);
    else await q("INSERT INTO rkjm (tahun_awal, tahun_rapor, program) VALUES ($1,$2,$3::jsonb)", [t.tahun, rapor.tahun_rapor || "", JSON.stringify(program)]);
  }
  if (rows.length) await q("UPDATE tahun_anggaran SET rkt = COALESCE(rkt, '{}'::jsonb) || $2::jsonb WHERE id=$1", [t.id, JSON.stringify({ rows: [...lama, ...rows] })]);
  revalidatePath("/", "layout");
  return { program: baru.length, kegiatan: rows.length };
}
