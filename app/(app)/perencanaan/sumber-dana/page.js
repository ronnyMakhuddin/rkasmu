import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif, getSumberDana } from "@/lib/tahun";
import { SUMBER_DANA } from "@/lib/constants";
import { rp } from "@/lib/format";
import { PageHeader, Card, Field, Empty, Alert } from "@/components/ui";

async function simpan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const kode = fd.get("kode");
  const nama = fd.get("nama") || SUMBER_DANA.find((s) => s.kode === kode)?.nama;
  const t1 = Number(fd.get("pagu_tahap1") || 0), t2 = Number(fd.get("pagu_tahap2") || 0);
  const pagu = Number(fd.get("pagu") || 0) || t1 + t2;
  const id = Number(fd.get("id") || 0);
  if (id) await q("UPDATE sumber_dana SET kode=$1, nama=$2, pagu=$3, pagu_tahap1=$4, pagu_tahap2=$5, keterangan=$6 WHERE id=$7", [kode, nama, pagu, t1, t2, fd.get("keterangan"), id]);
  else await q("INSERT INTO sumber_dana (tahun_id, kode, nama, pagu, pagu_tahap1, pagu_tahap2, keterangan) VALUES ($1,$2,$3,$4,$5,$6,$7)", [t.id, kode, nama, pagu, t1, t2, fd.get("keterangan")]);
  revalidatePath("/perencanaan/sumber-dana");
}

async function hapus(fd) {
  "use server";
  await requireUser(["admin", "bendahara"]);
  await q("DELETE FROM sumber_dana WHERE id=$1", [Number(fd.get("id"))]);
  revalidatePath("/perencanaan/sumber-dana");
}

export default async function SumberDana({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const list = await q(
    `SELECT s.*, COALESCE((SELECT sum(jumlah) FROM rkas_item r WHERE r.sumber_dana_id=s.id),0) AS dianggarkan,
            COALESCE((SELECT sum(nominal) FROM bku b WHERE b.sumber_dana_id=s.id AND b.jenis='penerimaan'),0) AS diterima
     FROM sumber_dana s WHERE tahun_id=$1 ORDER BY id`, [t.id]);
  const edit = sp?.edit ? list.find((x) => x.id === Number(sp.edit)) : null;
  const total = list.reduce((a, b) => a + Number(b.pagu), 0);

  return (
    <>
      <PageHeader title="Pagu & Sumber Dana" subtitle={`Tahun Anggaran ${t.tahun} — dasar penyusunan RKAS (BOSP, BPOPP, BOSDA, SiLPA, dll.)`} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Daftar Sumber Dana" className="lg:col-span-2" bodyClass="overflow-x-auto">
          {list.length === 0 ? <Empty>Belum ada sumber dana. Tambahkan pagu BOSP Reguler terlebih dahulu.</Empty> : (
            <table className="tbl">
              <thead><tr><th>Sumber</th><th className="num">Tahap I</th><th className="num">Tahap II</th><th className="num">Pagu</th><th className="num">Di RKAS</th><th className="num">Diterima</th><th></th></tr></thead>
              <tbody>
                {list.map((s) => {
                  const selisih = Number(s.pagu) - Number(s.dianggarkan);
                  return (
                    <tr key={s.id}>
                      <td><p className="font-semibold text-slate-900">{s.nama}</p><p className="text-xs text-slate-400">{s.keterangan}</p></td>
                      <td className="num">{rp(s.pagu_tahap1, false)}</td>
                      <td className="num">{rp(s.pagu_tahap2, false)}</td>
                      <td className="num font-semibold">{rp(s.pagu, false)}</td>
                      <td className="num">{rp(s.dianggarkan, false)}<p className={`text-xs ${selisih === 0 ? "text-emerald-600" : "text-amber-600"}`}>{selisih === 0 ? "seimbang" : `sisa ${rp(selisih, false)}`}</p></td>
                      <td className="num">{rp(s.diterima, false)}</td>
                      <td className="whitespace-nowrap text-right">
                        {canEdit(me) && <a href={`?edit=${s.id}`} className="btn-ghost btn-sm">Ubah</a>}
                        {canEdit(me) && <form action={hapus} className="inline"><input type="hidden" name="id" value={s.id} /><button className="btn-ghost btn-sm text-red-600">Hapus</button></form>}
                      </td>
                    </tr>
                  );
                })}
                <tr><td className="font-bold">Total</td><td /><td /><td className="num font-bold">{rp(total, false)}</td><td colSpan={3} /></tr>
              </tbody>
            </table>
          )}
        </Card>
        {canEdit(me) && (
          <Card title={edit ? "Ubah Sumber Dana" : "Tambah Sumber Dana"}>
            <form action={simpan} className="grid gap-3">
              {edit && <input type="hidden" name="id" value={edit.id} />}
              <Field label="Jenis Sumber Dana">
                <select name="kode" className="input" defaultValue={edit?.kode || "BOSP_REG"}>
                  {SUMBER_DANA.map((s) => <option key={s.kode} value={s.kode}>{s.nama}</option>)}
                </select>
              </Field>
              <Field label="Nama tampilan (opsional)"><input name="nama" className="input" defaultValue={edit?.nama || ""} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Pagu Tahap I"><input name="pagu_tahap1" type="number" className="input" defaultValue={edit ? Number(edit.pagu_tahap1) : ""} /></Field>
                <Field label="Pagu Tahap II"><input name="pagu_tahap2" type="number" className="input" defaultValue={edit ? Number(edit.pagu_tahap2) : ""} /></Field>
              </div>
              <Field label="Pagu Total" hint="Kosongkan agar dihitung Tahap I + II"><input name="pagu" type="number" className="input" defaultValue={edit ? Number(edit.pagu) : ""} /></Field>
              <Field label="Keterangan" hint="mis. jumlah murid × satuan biaya"><input name="keterangan" className="input" defaultValue={edit?.keterangan || ""} /></Field>
              <button className="btn-primary">Simpan</button>
            </form>
          </Card>
        )}
      </div>
      <div className="mt-4">
        <Alert tone="blue" title="Ketentuan Permendikdasmen No. 8 Tahun 2026">
          Sisa dana tahun lalu (SiLPA) hanya boleh digunakan setelah dicatat dalam RKAS (Pasal 54). Laporan realisasi Tahap I paling lambat 31 Juli, laporan tahunan paling lambat 31 Januari tahun berikutnya (Pasal 56).
        </Alert>
      </div>
    </>
  );
}
