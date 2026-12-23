import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { requireUser, canEdit, canApprove } from "@/lib/auth";
import { getTahunAktif, getSekolah, getSumberDana } from "@/lib/tahun";
import { KOMPONEN, komponenNama } from "@/lib/constants";
import { validasiRkas } from "@/lib/validasi";
import { cekLarangan, REK_PERBAIKAN, TAHAP_PENYUSUNAN } from "@/lib/aturan";
import { rp, tgl, today } from "@/lib/format";
import { PageHeader, Card, Badge, Empty, Alert } from "@/components/ui";
import RkasForm from "@/components/RkasForm";
import { CheckCircle2, XCircle, Printer, FileSpreadsheet } from "lucide-react";

async function editable() {
  const t = await getTahunAktif();
  return t.status_rkas === "draft";
}

async function simpan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  if (!(await editable())) redirect("/perencanaan/rkas?err=kunci");
  const t = await getTahunAktif();
  const keg = await one("SELECT * FROM ref_kegiatan WHERE kode=$1", [fd.get("kegiatan_kode")]);
  const rekNama = (await one("SELECT nama FROM ref_rekening WHERE kode=$1", [fd.get("rekening_kode")]))?.nama || "";
  const larang = cekLarangan(String(fd.get("uraian") || ""), rekNama);
  if (larang) redirect(`/perencanaan/rkas?err=larang&x=${encodeURIComponent(larang)}`);
  if (REK_PERBAIKAN.includes(String(fd.get("rekening_kode")))) redirect("/perencanaan/rkas?err=kak");
  const v = [
    t.id, Number(fd.get("sumber_dana_id")) || null, keg?.kode, keg?.uraian, keg?.komponen, fd.get("rekening_kode"), fd.get("barang_id") || null,
    fd.get("uraian"), fd.get("spesifikasi") || null, fd.get("satuan") || null, Number(fd.get("volume") || 0), Number(fd.get("harga_satuan") || 0),
    Number(fd.get("harga_maks") || 0), Number(fd.get("tahap") || 1), Number(fd.get("bulan") || 1), fd.get("is_buku") === "on", fd.get("keterangan") || null,
  ];
  const id = Number(fd.get("id") || 0);
  if (id) {
    await q(`UPDATE rkas_item SET tahun_id=$1, sumber_dana_id=$2, kegiatan_kode=$3, kegiatan_uraian=$4, komponen=$5, rekening_kode=$6, barang_id=$7, uraian=$8,
      spesifikasi=$9, satuan=$10, volume=$11, harga_satuan=$12, harga_maks=$13, tahap=$14, bulan=$15, is_buku=$16, keterangan=$17 WHERE id=$18`, [...v, id]);
  } else {
    await q(`INSERT INTO rkas_item (tahun_id, sumber_dana_id, kegiatan_kode, kegiatan_uraian, komponen, rekening_kode, barang_id, uraian, spesifikasi, satuan, volume, harga_satuan, harga_maks, tahap, bulan, is_buku, keterangan)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`, v);
  }
  redirect("/perencanaan/rkas?ok=1");
}

async function hapus(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  if (!(await editable())) redirect("/perencanaan/rkas?err=kunci");
  await q("DELETE FROM rkas_item WHERE id=$1 AND kak_id IS NULL", [Number(fd.get("id"))]);
  revalidatePath("/perencanaan/rkas");
}

async function simpanPenyusunan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator", "kepsek"]);
  const t = await getTahunAktif();
  const py = {};
  for (const x of TAHAP_PENYUSUNAN) py[x.key] = fd.get(`py_${x.key}`) === "on";
  for (const k of ["tanggal_rapat", "tempat_rapat", "peserta", "hasil"]) py[k] = String(fd.get(k) || "");
  await q("UPDATE tahun_anggaran SET penyusunan=$2::jsonb WHERE id=$1", [t.id, JSON.stringify(py)]);
  redirect("/perencanaan/rkas?ok=py");
}

async function ubahStatus(fd) {
  "use server";
  const s = await requireUser();
  const t = await getTahunAktif();
  const to = fd.get("to");
  if (to === "diajukan" && canEdit(s)) await q("UPDATE tahun_anggaran SET status_rkas='diajukan' WHERE id=$1", [t.id]);
  if (to === "disahkan" && canApprove(s)) await q("UPDATE tahun_anggaran SET status_rkas='disahkan', tanggal_pengesahan=$2 WHERE id=$1", [t.id, fd.get("tanggal") || today()]);
  if (to === "draft" && canApprove(s)) await q("UPDATE tahun_anggaran SET status_rkas='draft' WHERE id=$1", [t.id]);
  if (to === "revisi" && (canApprove(s) || canEdit(s))) await q("UPDATE tahun_anggaran SET status_rkas='draft', versi=versi+1 WHERE id=$1", [t.id]);
  revalidatePath("/", "layout");
}

const STATUS = { draft: ["yellow", "Draf"], diajukan: ["blue", "Diajukan ke Kepala Sekolah"], disahkan: ["green", "Disahkan"] };

export default async function Rkas({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const sekolah = await getSekolah();
  const [kegiatan, rekening, sumber, items, val] = await Promise.all([
    q("SELECT kode, sub_program, uraian FROM ref_kegiatan ORDER BY sub_program, kode"),
    q("SELECT kode, nama, blok FROM ref_rekening ORDER BY blok, kode"),
    getSumberDana(t.id),
    q(`SELECT r.*, sd.nama AS sumber_nama FROM rkas_item r LEFT JOIN sumber_dana sd ON sd.id=r.sumber_dana_id WHERE r.tahun_id=$1
       ${sp?.k ? "AND r.komponen = $2" : ""} ORDER BY r.komponen NULLS LAST, r.kegiatan_kode, r.id`, sp?.k ? [t.id, sp.k] : [t.id]),
    validasiRkas(t.id, sekolah, t),
  ]);
  const edit = sp?.edit ? await one("SELECT * FROM rkas_item WHERE id=$1", [Number(sp.edit)]) : null;
  const bisaUbah = canEdit(me) && t.status_rkas === "draft";
  const [tone, label] = STATUS[t.status_rkas] || STATUS.draft;

  const perKomp = {};
  for (const r of val.rekap) perKomp[r.komponen || "-"] = (perKomp[r.komponen || "-"] || 0) + Number(r.total);
  const groups = {};
  for (const it of items) (groups[`${it.kegiatan_kode}|${it.kegiatan_uraian}`] ||= []).push(it);

  return (
    <>
      <PageHeader title="Penyusunan RKAS" subtitle={`Tahun Anggaran ${t.tahun} · Versi ${t.versi}${t.tanggal_pengesahan ? ` · disahkan ${tgl(t.tanggal_pengesahan)}` : ""}`}>
        <Badge tone={tone}>{label}</Badge>
        <Link href="/cetak/rkas" target="_blank" className="btn-outline"><Printer size={16} /> Cetak RKAS</Link>
        {bisaUbah && <Link href="/perencanaan/rkas/import" className="btn-outline"><FileSpreadsheet size={16} /> Import Excel</Link>}
        {t.status_rkas === "draft" && canEdit(me) && (
          <form action={ubahStatus}><input type="hidden" name="to" value="diajukan" /><button className="btn-primary">Ajukan Pengesahan</button></form>
        )}
        {t.status_rkas === "diajukan" && canApprove(me) && (
          <>
            <form action={ubahStatus} className="flex gap-2"><input type="hidden" name="to" value="disahkan" /><input type="date" name="tanggal" defaultValue={today()} className="input w-40" /><button className="btn-primary">Sahkan</button></form>
            <form action={ubahStatus}><input type="hidden" name="to" value="draft" /><button className="btn-outline">Kembalikan</button></form>
          </>
        )}
        {t.status_rkas === "disahkan" && (canApprove(me) || canEdit(me)) && (
          <form action={ubahStatus}><input type="hidden" name="to" value="revisi" /><button className="btn-outline">Buat Revisi RKAS</button></form>
        )}
      </PageHeader>

      <div className="space-y-4">
        {sp?.err === "larang" && <Alert tone="red" title="Belanja tidak boleh dianggarkan">“{sp.x}” termasuk belanja yang dilarang (cetak sampul raport, sampul ijazah, cetak ijazah, cetak kalender).</Alert>}
        {sp?.err === "kak" && <Alert tone="red" title="Gunakan KAK Perbaikan Bangunan">Belanja bahan bangunan dan upah tukang dianggarkan lewat menu <Link className="underline" href="/perencanaan/kak">KAK Perbaikan Bangunan</Link> (kategori ringan, maks. Rp 17.400.000 per perbaikan).</Alert>}
        {sp?.ok === "py" && <Alert tone="green">Tahapan penyusunan RKAS disimpan.</Alert>}
        {sp?.err === "kunci" && <Alert tone="red">RKAS sedang diajukan/disahkan dan terkunci. Buat revisi untuk mengubah.</Alert>}
        {sumber.length === 0 && <Alert tone="yellow" title="Isi pagu terlebih dahulu">Tambahkan sumber dana di menu <Link className="underline" href="/perencanaan/sumber-dana">Pagu & Sumber Dana</Link>.</Alert>}

        <details className="card group" open={!TAHAP_PENYUSUNAN.every((x) => t.penyusunan?.[x.key])}>
          <summary className="flex cursor-pointer items-center justify-between px-5 py-3 text-sm font-bold text-slate-900">
            <span>Tahapan Penyusunan RKAS ({TAHAP_PENYUSUNAN.filter((x) => t.penyusunan?.[x.key]).length}/{TAHAP_PENYUSUNAN.length})</span>
            <Link href="/cetak/penyusunan" target="_blank" className="btn-outline btn-sm">Cetak Undangan, Daftar Hadir & Notulen Rapat</Link>
          </summary>
          <form action={simpanPenyusunan} className="grid gap-4 border-t border-slate-100 p-5 lg:grid-cols-2">
            <div className="space-y-2">
              {TAHAP_PENYUSUNAN.map((x, i) => (
                <label key={x.key} className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name={`py_${x.key}`} defaultChecked={!!t.penyusunan?.[x.key]} className="mt-0.5 h-4 w-4 accent-emerald-700" />
                  <span>{i + 1}. {x.label}</span>
                </label>
              ))}
              <p className="pt-1 text-xs text-slate-500">Hasil kesepakatan pembahasan bersama menjadi dasar kebutuhan anggaran 1 tahun. Simpan foto dan notulen untuk uji fisik auditor.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Tanggal rapat pembahasan</span><input type="date" name="tanggal_rapat" defaultValue={t.penyusunan?.tanggal_rapat || ""} className="input" /></label>
              <label><span className="label">Tempat</span><input name="tempat_rapat" defaultValue={t.penyusunan?.tempat_rapat || ""} className="input" /></label>
              <label className="sm:col-span-2"><span className="label">Peserta (Kepsek, Tim BOSP, Komite, warga sekolah)</span><input name="peserta" defaultValue={t.penyusunan?.peserta || ""} className="input" /></label>
              <label className="sm:col-span-2"><span className="label">Ringkasan hasil / kesepakatan (masuk ke notulen)</span><textarea name="hasil" rows={4} defaultValue={t.penyusunan?.hasil || ""} className="input" /></label>
              <div><button className="btn-primary btn-sm">Simpan Tahapan</button></div>
            </div>
          </form>
        </details>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Validasi Juknis BOSP" className="lg:col-span-1">
            <ul className="space-y-3">
              {val.cek.map((c, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  {c.ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /> : <XCircle size={18} className="mt-0.5 shrink-0 text-red-500" />}
                  <div><p className="font-medium text-slate-800">{c.label}</p><p className="text-xs text-slate-500">{c.nilai} · {c.dasar}</p></div>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Rekap per Komponen (Pasal 42)" className="lg:col-span-2" bodyClass="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Komponen</th><th className="num">Jumlah</th><th className="num">% Total</th></tr></thead>
              <tbody>
                {KOMPONEN.filter((k) => perKomp[k.kode]).map((k) => (
                  <tr key={k.kode}>
                    <td><Link href={`?k=${k.kode}`} className="hover:text-brand-700">{k.kode}. {k.nama}</Link></td>
                    <td className="num">{rp(perKomp[k.kode], false)}</td>
                    <td className="num">{val.totalRkas ? ((perKomp[k.kode] / val.totalRkas) * 100).toFixed(1) : 0}%</td>
                  </tr>
                ))}
                <tr><td className="font-bold">Total RKAS</td><td className="num font-bold">{rp(val.totalRkas, false)}</td><td className="num">Pagu {rp(val.totalPagu, false)}</td></tr>
              </tbody>
            </table>
          </Card>
        </div>

        {bisaUbah && sumber.length > 0 && (
          <Card title={edit ? "Ubah Rincian Belanja" : "Tambah Rincian Belanja"}>
            <RkasForm key={edit?.id || "baru"} action={simpan} kegiatan={kegiatan} rekening={rekening} sumber={sumber} item={edit} />
          </Card>
        )}

        <Card
          title={`Rincian RKAS ${sp?.k ? `— Komponen ${sp.k}. ${komponenNama(sp.k)}` : ""}`}
          action={sp?.k && <Link href="/perencanaan/rkas" className="text-xs font-semibold text-brand-700">Tampilkan semua</Link>}
          bodyClass="overflow-x-auto"
        >
          {items.length === 0 ? <Empty>Belum ada rincian belanja.</Empty> : (
            <table className="tbl">
              <thead><tr><th>Rekening / Uraian</th><th className="num">Vol</th><th className="num">Harga</th><th className="num">Jumlah</th><th>Tahap/Bln</th><th>Sumber</th><th></th></tr></thead>
              <tbody>
                {Object.entries(groups).map(([g, its]) => {
                  const [kode, ur] = g.split("|");
                  return [
                    <tr key={g}><td colSpan={7} className="bg-brand-50/60 text-xs font-bold text-brand-900">{kode} — {ur} <span className="float-right">{rp(its.reduce((a, b) => a + Number(b.jumlah), 0))}</span></td></tr>,
                    ...its.map((it) => (
                      <tr key={it.id}>
                        <td>
                          <p className="font-medium text-slate-900">{it.uraian} {it.is_buku && <Badge tone="blue">buku</Badge>} {it.kak_id && <Link href={`/perencanaan/kak?edit=${it.kak_id}`}><Badge tone="yellow">KAK</Badge></Link>}</p>
                          <p className="text-xs text-slate-400">{it.rekening_kode}{it.spesifikasi ? ` · ${it.spesifikasi}` : ""}</p>
                          {Number(it.harga_maks) > 0 && Number(it.harga_satuan) > Number(it.harga_maks) && <p className="text-xs text-red-600">Melebihi harga maks Rp {Number(it.harga_maks).toLocaleString("id-ID")}</p>}
                        </td>
                        <td className="num">{Number(it.volume).toLocaleString("id-ID")} {it.satuan}</td>
                        <td className="num">{rp(it.harga_satuan, false)}</td>
                        <td className="num font-semibold">{rp(it.jumlah, false)}</td>
                        <td>T{it.tahap}/{it.bulan}</td>
                        <td className="text-xs">{it.sumber_nama}</td>
                        <td className="whitespace-nowrap text-right">
                          {bisaUbah && !it.kak_id && <Link href={`?edit=${it.id}`} className="btn-ghost btn-sm">Ubah</Link>}
                          {bisaUbah && !it.kak_id && <form action={hapus} className="inline"><input type="hidden" name="id" value={it.id} /><button className="btn-ghost btn-sm text-red-600">Hapus</button></form>}
                        </td>
                      </tr>
                    )),
                  ];
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
