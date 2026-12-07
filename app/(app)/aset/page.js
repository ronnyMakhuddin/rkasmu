import Link from "next/link";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { rp, tgl, isoDate, today } from "@/lib/format";
import { PageHeader, Card, Badge, Empty, Field, Alert } from "@/components/ui";
import { Printer, Tags } from "lucide-react";

async function simpan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const id = Number(fd.get("id") || 0);
  const v = [fd.get("nama"), fd.get("merk_tipe") || null, fd.get("spesifikasi") || null, Number(fd.get("jumlah") || 1), fd.get("satuan") || null,
    Number(fd.get("harga_satuan") || 0), fd.get("tanggal_perolehan") || null, fd.get("no_bast") || null, fd.get("label_kode") || null,
    fd.get("lokasi") || null, fd.get("kondisi") || "Baik", fd.get("sudah_label") === "on", fd.get("sudah_foto") === "on", fd.get("keterangan") || null, fd.get("kode_rekening") || null];
  if (id) await q(`UPDATE aset SET nama=$1, merk_tipe=$2, spesifikasi=$3, jumlah=$4, satuan=$5, harga_satuan=$6, tanggal_perolehan=$7, no_bast=$8, label_kode=$9,
      lokasi=$10, kondisi=$11, sudah_label=$12, sudah_foto=$13, keterangan=$14, kode_rekening=$15 WHERE id=$16`, [...v, id]);
  else await q(`INSERT INTO aset (nama, merk_tipe, spesifikasi, jumlah, satuan, harga_satuan, tanggal_perolehan, no_bast, label_kode, lokasi, kondisi, sudah_label, sudah_foto, keterangan, kode_rekening, tahun_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`, [...v, t.id]);
  redirect("/aset?ok=1");
}

async function buatLabel() {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const list = await q("SELECT id, kode_rekening, tanggal_perolehan FROM aset WHERE label_kode IS NULL ORDER BY id");
  let n = (await one("SELECT count(*)::int AS n FROM aset WHERE label_kode IS NOT NULL")).n;
  for (const a of list) {
    n += 1;
    const th = a.tanggal_perolehan ? isoDate(a.tanggal_perolehan).slice(0, 4) : t.tahun;
    await q("UPDATE aset SET label_kode=$1 WHERE id=$2", [`SMKMU/${th}/${(a.kode_rekening || "0").replace(/\./g, "")}/${String(n).padStart(4, "0")}`, a.id]);
  }
  redirect("/aset?ok=label");
}

async function hapus(fd) {
  "use server";
  await requireUser(["admin", "bendahara"]);
  await q("DELETE FROM aset WHERE id=$1", [Number(fd.get("id"))]);
  redirect("/aset");
}

export default async function Aset({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const list = await q("SELECT a.*, a.tanggal_perolehan::text AS tgl FROM aset a ORDER BY a.tanggal_perolehan DESC NULLS LAST, a.id DESC");
  const e = sp?.edit ? await one("SELECT *, tanggal_perolehan::text AS tgl FROM aset WHERE id=$1", [Number(sp.edit)]) : null;
  const tanpaLabel = list.filter((a) => !a.sudah_label).length, tanpaFoto = list.filter((a) => !a.sudah_foto).length;
  const total = list.reduce((a, b) => a + Number(b.nilai), 0);
  return (
    <>
      <PageHeader title="Aset Sekolah & BAST" subtitle={`Inventaris hasil belanja modal · ${list.length} item · nilai ${rp(total)}`}>
        <Link href="/cetak/aset" target="_blank" className="btn-outline"><Printer size={16} /> Buku Inventaris</Link>
        <Link href="/cetak/label-aset" target="_blank" className="btn-outline"><Tags size={16} /> Cetak Label</Link>
        {canEdit(me) && <form action={buatLabel}><button className="btn-primary">Buat Kode Label Otomatis</button></form>}
      </PageHeader>
      <div className="space-y-4">
        {sp?.ok && <Alert tone="green">{sp.ok === "label" ? "Kode label dibuat untuk aset yang belum berkode." : "Aset disimpan."}</Alert>}
        {(tanpaLabel > 0 || tanpaFoto > 0) && <Alert tone="yellow">{tanpaLabel} aset belum dilabel, {tanpaFoto} aset belum difoto (barang fisik, bukan kardus). Lakukan stock opname berkala sesuai Permendagri 19/2016.</Alert>}
        {canEdit(me) && (
          <Card title={e ? "Ubah Aset" : "Tambah Aset Manual"}>
            <form action={simpan} className="grid gap-3 sm:grid-cols-4" key={e?.id || "baru"}>
              {e && <input type="hidden" name="id" value={e.id} />}
              <Field label="Nama barang" className="sm:col-span-2"><input name="nama" required defaultValue={e?.nama || ""} className="input" /></Field>
              <Field label="Merk/Tipe"><input name="merk_tipe" defaultValue={e?.merk_tipe || ""} className="input" /></Field>
              <Field label="Kode rekening"><input name="kode_rekening" defaultValue={e?.kode_rekening || ""} className="input" /></Field>
              <Field label="Spesifikasi" className="sm:col-span-2"><input name="spesifikasi" defaultValue={e?.spesifikasi || ""} className="input" /></Field>
              <Field label="Jumlah"><input name="jumlah" type="number" step="any" defaultValue={e ? Number(e.jumlah) : 1} className="input" /></Field>
              <Field label="Satuan"><input name="satuan" defaultValue={e?.satuan || "Unit"} className="input" /></Field>
              <Field label="Harga satuan"><input name="harga_satuan" type="number" defaultValue={e ? Number(e.harga_satuan) : ""} className="input" /></Field>
              <Field label="Tanggal perolehan"><input name="tanggal_perolehan" type="date" defaultValue={e?.tgl || today()} className="input" /></Field>
              <Field label="No. BAST"><input name="no_bast" defaultValue={e?.no_bast || ""} className="input" /></Field>
              <Field label="Kode label"><input name="label_kode" defaultValue={e?.label_kode || ""} className="input" /></Field>
              <Field label="Lokasi/Ruang"><input name="lokasi" defaultValue={e?.lokasi || ""} className="input" /></Field>
              <Field label="Kondisi"><select name="kondisi" defaultValue={e?.kondisi || "Baik"} className="input"><option>Baik</option><option>Rusak Ringan</option><option>Rusak Berat</option></select></Field>
              <Field label="Keterangan" className="sm:col-span-2"><input name="keterangan" defaultValue={e?.keterangan || ""} className="input" /></Field>
              <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="sudah_label" defaultChecked={e?.sudah_label} className="h-4 w-4 accent-emerald-700" /> Label terpasang</label>
              <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="sudah_foto" defaultChecked={e?.sudah_foto} className="h-4 w-4 accent-emerald-700" /> Sudah difoto</label>
              <div className="sm:col-span-4 flex gap-2"><button className="btn-primary">Simpan</button>{e && <Link href="/aset" className="btn-outline">Batal</Link>}</div>
            </form>
          </Card>
        )}
        <Card bodyClass="overflow-x-auto">
          {list.length === 0 ? <Empty>Belum ada aset. Aset otomatis dibuat dari transaksi belanja modal (tombol “Catat ke Daftar Aset” di detail BKU).</Empty> : (
            <table className="tbl">
              <thead><tr><th>Kode Label</th><th>Nama / Spesifikasi</th><th className="num">Jml</th><th className="num">Nilai</th><th>Perolehan</th><th>BAST</th><th>Lokasi/Kondisi</th><th>Status</th><th></th></tr></thead>
              <tbody>{list.map((a) => (
                <tr key={a.id}>
                  <td className="text-xs font-mono">{a.label_kode || "-"}</td>
                  <td><p className="font-medium text-slate-900">{a.nama}</p><p className="text-xs text-slate-400">{[a.merk_tipe, a.spesifikasi].filter(Boolean).join(" · ")}</p></td>
                  <td className="num">{Number(a.jumlah)} {a.satuan}</td>
                  <td className="num">{rp(a.nilai, false)}</td>
                  <td className="whitespace-nowrap">{tgl(a.tgl)}</td>
                  <td className="text-xs">{a.bku_id ? <Link target="_blank" href={`/cetak/bast/${a.bku_id}`} className="text-brand-700 underline">{a.no_bast}</Link> : a.no_bast}</td>
                  <td className="text-xs">{a.lokasi || "-"}<br />{a.kondisi}</td>
                  <td className="space-x-1 whitespace-nowrap"><Badge tone={a.sudah_label ? "green" : "red"}>label</Badge><Badge tone={a.sudah_foto ? "green" : "red"}>foto</Badge></td>
                  <td className="whitespace-nowrap">
                    {canEdit(me) && <Link href={`?edit=${a.id}`} className="btn-ghost btn-sm">Ubah</Link>}
                    {canEdit(me) && <form action={hapus} className="inline"><input type="hidden" name="id" value={a.id} /><button className="btn-ghost btn-sm text-red-600">Hapus</button></form>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
