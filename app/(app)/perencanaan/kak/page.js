import Link from "next/link";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif, getSekolah, getSumberDana } from "@/lib/tahun";
import { REK_BAHAN_BANGUNAN, REK_UPAH_TUKANG, BATAS_PERBAIKAN } from "@/lib/aturan";
import { rp, today } from "@/lib/format";
import { PageHeader, Card, Alert, Badge, Empty } from "@/components/ui";
import KakForm from "@/components/KakForm";
import { Printer, Plus } from "lucide-react";

async function fileData(f) {
  if (!f || typeof f === "string" || !f.size) return null;
  if (!f.type.startsWith("image/") || f.size > 2 * 1024 * 1024) return "ERR";
  return `data:${f.type};base64,${Buffer.from(await f.arrayBuffer()).toString("base64")}`;
}

async function simpan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const s = await getSekolah();
  const batas = Number(s.batas_perbaikan || BATAS_PERBAIKAN);
  let rincian = [];
  try { rincian = JSON.parse(String(fd.get("rincian") || "[]")).filter((r) => String(r.uraian || "").trim()); } catch {}
  rincian = rincian.map((r) => ({ kelompok: ["A", "B", "C"].includes(r.kelompok) ? r.kelompok : "A", uraian: String(r.uraian).trim(), volume: Number(r.volume || 0), satuan: String(r.satuan || ""), harga: Math.round(Number(r.harga || 0)) }));
  const total = rincian.reduce((a, r) => a + r.volume * r.harga, 0);
  const id0 = Number(fd.get("id") || 0);
  if (total > batas) redirect(`/perencanaan/kak?err=batas${id0 ? `&edit=${id0}` : "&baru=1"}`);
  const fl = await fileData(fd.get("foto_lokasi")), fdp = await fileData(fd.get("foto_dapodik"));
  if (fl === "ERR" || fdp === "ERR") redirect(`/perencanaan/kak?err=foto${id0 ? `&edit=${id0}` : "&baru=1"}`);
  const v = [t.id, fd.get("judul"), fd.get("lokasi") || null, fd.get("kegiatan_kode") || "05.08.01.", fd.get("latar_belakang"), fd.get("maksud"), fd.get("tujuan"),
    fd.get("spesifikasi") || null, fd.get("metode") || null, fd.get("volume_pekerjaan") || null, fd.get("jadwal") || null, Number(fd.get("bulan") || 7), Number(fd.get("tahap") || 2),
    Number(fd.get("sumber_dana_id")) || null, fd.get("rekening_alat") || null, JSON.stringify(rincian)];
  let id = id0;
  if (id) {
    await q(`UPDATE kak_perbaikan SET tahun_id=$1, judul=$2, lokasi=$3, kegiatan_kode=$4, latar_belakang=$5, maksud=$6, tujuan=$7, spesifikasi=$8, metode=$9,
      volume_pekerjaan=$10, jadwal=$11, bulan=$12, tahap=$13, sumber_dana_id=$14, rekening_alat=$15, rincian=$16::jsonb, kategori='ringan' WHERE id=$17`, [...v, id]);
  } else {
    id = (await one(`INSERT INTO kak_perbaikan (tahun_id, judul, lokasi, kegiatan_kode, latar_belakang, maksud, tujuan, spesifikasi, metode, volume_pekerjaan, jadwal, bulan, tahap, sumber_dana_id, rekening_alat, rincian, tanggal)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17) RETURNING id`, [...v, today()])).id;
  }
  if (fl) await q("UPDATE kak_perbaikan SET foto_lokasi=$1 WHERE id=$2", [fl, id]);
  if (fdp) await q("UPDATE kak_perbaikan SET foto_dapodik=$1 WHERE id=$2", [fdp, id]);

  // Sinkron ke RKAS (hanya saat RKAS masih draf)
  if (t.status_rkas !== "draft") redirect(`/perencanaan/kak?ok=simpan_kunci&edit=${id}`);
  const keg = await one("SELECT * FROM ref_kegiatan WHERE kode=$1", [v[3]]);
  await q("DELETE FROM rkas_item WHERE kak_id=$1", [id]);
  const rek = { A: REK_BAHAN_BANGUNAN, B: REK_UPAH_TUKANG, C: v[14] };
  for (const r of rincian) {
    await q(`INSERT INTO rkas_item (tahun_id, sumber_dana_id, kegiatan_kode, kegiatan_uraian, komponen, rekening_kode, uraian, spesifikasi, satuan, volume, harga_satuan, tahap, bulan, keterangan, kak_id)
      VALUES ($1,$2,$3,$4,'h',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [t.id, v[13], keg?.kode || v[3], keg?.uraian || "Pemeliharaan Prasarana", rek[r.kelompok], r.uraian, `${v[1]}${v[2] ? ` — ${v[2]}` : ""}`, r.satuan, r.volume, r.harga, v[12], v[11], "KAK perbaikan ringan", id]);
  }
  redirect(`/perencanaan/kak?ok=simpan&edit=${id}`);
}

async function hapus(fd) {
  "use server";
  await requireUser(["admin", "bendahara"]);
  const t = await getTahunAktif();
  if (t.status_rkas !== "draft") redirect("/perencanaan/kak?err=kunci");
  const id = Number(fd.get("id"));
  await q("DELETE FROM rkas_item WHERE kak_id=$1", [id]);
  await q("DELETE FROM kak_perbaikan WHERE id=$1", [id]);
  redirect("/perencanaan/kak");
}

async function ubahStatus(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "kepsek"]);
  await q("UPDATE kak_perbaikan SET status=$2 WHERE id=$1", [Number(fd.get("id")), fd.get("status")]);
  redirect("/perencanaan/kak");
}

const STATUS = { draft: ["yellow", "Draf"], ditandatangani: ["blue", "Ditandatangani Kepsek"], diserahkan: ["green", "Diserahkan ke Tim BOSP Cabdin"] };

export default async function Kak({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const s = await getSekolah();
  const batas = Number(s.batas_perbaikan || BATAS_PERBAIKAN);
  const [list, kegiatan, sumber, sewa] = await Promise.all([
    q(`SELECT k.id, k.judul, k.lokasi, k.status, k.rincian, (SELECT COALESCE(sum(jumlah),0) FROM rkas_item r WHERE r.kak_id=k.id) AS di_rkas
       FROM kak_perbaikan k WHERE tahun_id=$1 ORDER BY id`, [t.id]),
    q("SELECT kode, uraian FROM ref_kegiatan WHERE komponen='h' ORDER BY kode"),
    getSumberDana(t.id),
    q("SELECT kode, nama FROM ref_rekening WHERE nama ILIKE 'Belanja Sewa%' ORDER BY kode"),
  ]);
  const edit = sp?.edit ? await one("SELECT *, foto_lokasi IS NOT NULL AS ada_foto_lokasi, foto_dapodik IS NOT NULL AS ada_foto_dapodik FROM kak_perbaikan WHERE id=$1", [Number(sp.edit)]) : null;
  if (edit) { delete edit.foto_lokasi; delete edit.foto_dapodik; }
  const showForm = canEdit(me) && (edit || sp?.baru);
  const totalOf = (k) => (k.rincian || []).reduce((a, r) => a + Number(r.volume) * Number(r.harga), 0);
  const MSG = { simpan: "KAK disimpan dan rincian otomatis dimasukkan ke RKAS (komponen h).", simpan_kunci: "KAK disimpan. RKAS sedang terkunci (diajukan/disahkan), jadi rincian belum masuk RKAS — buat revisi RKAS lalu simpan ulang KAK ini." };
  const ERR = { batas: `Total melebihi Rp ${batas.toLocaleString("id-ID")}. Perbaikan harus tetap kategori ringan.`, foto: "Foto harus berupa gambar maksimal 2 MB.", kunci: "RKAS terkunci; buat revisi terlebih dahulu." };

  return (
    <>
      <PageHeader title="KAK Perbaikan Bangunan" subtitle={`Kerangka Acuan Kerja perbaikan ringan · TA ${t.tahun} · maks. ${rp(batas)} per perbaikan (bahan bangunan + upah tukang)`}>
        {canEdit(me) && !showForm && <Link href="?baru=1" className="btn-primary"><Plus size={16} /> Buat KAK</Link>}
      </PageHeader>
      <div className="space-y-4">
        {sp?.ok && <Alert tone={sp.ok === "simpan" ? "green" : "yellow"}>{MSG[sp.ok]}</Alert>}
        {sp?.err && <Alert tone="red">{ERR[sp.err]}</Alert>}
        <Alert tone="blue" title="Ketentuan perbaikan bangunan 2027">
          Hanya kategori <b>ringan</b>, nilai maksimal {rp(batas)} per perbaikan sesuai batas kapitalisasi Pergub Jatim No. 52 Tahun 2024, terdiri dari belanja bahan bangunan (5.1.02.01.01.0001) dan upah tukang (5.1.02.02.01.0016).
          KAK ditandatangani Kepala Sekolah dan diserahkan ke Tim BOSP Cabang Dinas sebagai syarat verifikasi (menghindari temuan BPK 2026 atas perbaikan kategori sedang/berat).
        </Alert>

        {showForm && (
          <Card title={edit ? `Ubah KAK: ${edit.judul}` : "KAK Baru"} action={edit && <Link href={`/cetak/kak/${edit.id}`} target="_blank" className="btn-outline btn-sm"><Printer size={14} /> Cetak KAK</Link>}>
            {sumber.length === 0 ? <p className="text-sm text-red-600">Isi Pagu & Sumber Dana terlebih dahulu.</p> : (
              <KakForm key={edit?.id || "baru"} action={simpan} kak={edit} kegiatan={kegiatan} sumber={sumber} sewa={sewa} batas={batas} />
            )}
          </Card>
        )}

        <Card title="Daftar KAK" bodyClass="overflow-x-auto">
          {list.length === 0 ? <Empty>Belum ada KAK perbaikan bangunan.</Empty> : (
            <table className="tbl">
              <thead><tr><th>Kegiatan</th><th className="num">Nilai KAK</th><th className="num">Di RKAS</th><th>Status</th><th></th></tr></thead>
              <tbody>{list.map((k) => {
                const tot = totalOf(k);
                const [tone, label] = STATUS[k.status] || STATUS.draft;
                return (
                  <tr key={k.id}>
                    <td><p className="font-medium text-slate-900">{k.judul}</p><p className="text-xs text-slate-400">{k.lokasi}</p></td>
                    <td className="num">{rp(tot, false)} {tot > batas && <Badge tone="red">lebih</Badge>}</td>
                    <td className="num">{rp(k.di_rkas, false)} {Math.round(k.di_rkas) !== Math.round(tot) && <Badge tone="yellow">belum sinkron</Badge>}</td>
                    <td>
                      <form action={ubahStatus} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={k.id} />
                        <select name="status" defaultValue={k.status} className="input py-1 text-xs">{Object.entries(STATUS).map(([v, [, l]]) => <option key={v} value={v}>{l}</option>)}</select>
                        <button className="btn-ghost btn-sm">OK</button>
                      </form>
                      <Badge tone={tone}>{label}</Badge>
                    </td>
                    <td className="whitespace-nowrap">
                      <Link href={`/cetak/kak/${k.id}`} target="_blank" className="btn-outline btn-sm"><Printer size={14} /> Cetak</Link>
                      {canEdit(me) && <Link href={`?edit=${k.id}`} className="btn-ghost btn-sm">Ubah</Link>}
                      {canEdit(me) && <form action={hapus} className="inline"><input type="hidden" name="id" value={k.id} /><button className="btn-ghost btn-sm text-red-600">Hapus</button></form>}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
