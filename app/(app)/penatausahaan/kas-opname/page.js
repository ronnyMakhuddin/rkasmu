import Link from "next/link";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { bkuDenganSaldo } from "@/lib/bku";
import { PECAHAN } from "@/lib/pecahan";
import { rp, tgl, today } from "@/lib/format";
import { PageHeader, Card, Empty, Badge, Field, Alert } from "@/components/ui";

async function simpan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator", "kepsek"]);
  const t = await getTahunAktif();
  const tanggal = String(fd.get("tanggal"));
  const pecahan = {};
  let fisik = 0;
  for (const p of PECAHAN) { const n = Number(fd.get(`p${p}`) || 0); pecahan[p] = n; fisik += n * p; }
  const rows = await bkuDenganSaldo(t.id);
  let tunai = 0, bank = 0;
  for (const r of rows) { if (r.tgl > tanggal) break; tunai = r.saldo_tunai; bank = r.saldo_bank; }
  await q("INSERT INTO kas_opname (tahun_id, tanggal, pecahan, saldo_fisik, saldo_buku, saldo_bank, catatan) VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7)",
    [t.id, tanggal, JSON.stringify(pecahan), fisik, tunai, bank, fd.get("catatan") || null]);
  redirect("/penatausahaan/kas-opname?ok=1");
}

async function hapus(fd) {
  "use server";
  await requireUser(["admin", "bendahara"]);
  await q("DELETE FROM kas_opname WHERE id=$1", [Number(fd.get("id"))]);
  redirect("/penatausahaan/kas-opname");
}

export default async function KasOpname({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const list = await q("SELECT *, tanggal::text AS tgl FROM kas_opname WHERE tahun_id=$1 ORDER BY tanggal DESC, id DESC", [t.id]);
  return (
    <>
      <PageHeader title="Pemeriksaan Kas (Kas Opname)" subtitle="Hitung fisik uang tunai dan cocokkan dengan saldo buku — dasar Berita Acara Pemeriksaan Kas" />
      <div className="space-y-4">
        {sp?.ok && <Alert tone="green">Hasil pemeriksaan kas disimpan.</Alert>}
        {canEdit(me) || me.role === "kepsek" ? (
          <Card title="Pemeriksaan Baru">
            <form action={simpan} className="grid gap-3 sm:grid-cols-5">
              <Field label="Tanggal pemeriksaan" className="sm:col-span-2"><input type="date" name="tanggal" defaultValue={today()} className="input" /></Field>
              <Field label="Catatan" className="sm:col-span-3"><input name="catatan" className="input" /></Field>
              {PECAHAN.map((p) => (
                <Field key={p} label={`${p >= 1000 ? "Kertas/Logam" : "Logam"} Rp ${p.toLocaleString("id-ID")} (lembar/keping)`}><input type="number" min="0" name={`p${p}`} className="input" /></Field>
              ))}
              <div className="sm:col-span-5"><button className="btn-primary">Simpan Hasil Hitung</button></div>
            </form>
          </Card>
        ) : null}
        <Card title="Riwayat" bodyClass="overflow-x-auto">
          {list.length === 0 ? <Empty>Belum ada pemeriksaan kas.</Empty> : (
            <table className="tbl">
              <thead><tr><th>Tanggal</th><th className="num">Saldo Buku Tunai</th><th className="num">Fisik</th><th className="num">Selisih</th><th>Catatan</th><th></th></tr></thead>
              <tbody>{list.map((k) => {
                const sel = Number(k.saldo_fisik) - Number(k.saldo_buku);
                return (
                  <tr key={k.id}>
                    <td>{tgl(k.tgl)}</td><td className="num">{rp(k.saldo_buku, false)}</td><td className="num">{rp(k.saldo_fisik, false)}</td>
                    <td className="num">{sel === 0 ? <Badge tone="green">sesuai</Badge> : <span className="text-red-600">{rp(sel, false)}</span>}</td>
                    <td>{k.catatan}</td>
                    <td className="whitespace-nowrap">
                      <Link target="_blank" href={`/cetak/kas-opname/${k.id}`} className="btn-outline btn-sm">Cetak Berita Acara</Link>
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
