import Link from "next/link";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { renumber } from "@/lib/bku";
import { rp, tgl, today } from "@/lib/format";
import { PageHeader, Card, Empty, Badge, Alert, Field, Stat } from "@/components/ui";
import { Printer } from "lucide-react";

async function setor(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  if (!ids.length) redirect("/penatausahaan/pajak?err=1");
  const rows = await q("SELECT * FROM bku WHERE id = ANY($1::int[]) AND jenis='pajak_pungut' AND setor_id IS NULL", [ids]);
  if (!rows.length) redirect("/penatausahaan/pajak?err=1");
  const total = rows.reduce((a, b) => a + Number(b.nominal), 0);
  const jenis = [...new Set(rows.map((r) => r.jenis_pajak))].join(", ");
  const media = rows.every((r) => r.media === "tunai") ? "tunai" : "bank";
  const n = await one("SELECT count(*)::int AS n FROM bku WHERE tahun_id=$1 AND jenis='pajak_setor'", [t.id]);
  const s = await one(
    `INSERT INTO bku (tahun_id, tanggal, no_bukti, jenis, media, uraian, nominal, jenis_pajak, ntpn, sumber_dana_id)
     VALUES ($1,$2,$3,'pajak_setor',$4,$5,$6,$7,$8,$9) RETURNING id`,
    [t.id, fd.get("tanggal"), `PJK-${String(n.n + 1).padStart(3, "0")}`, media, `Setor ${jenis} ke Kas Negara`, total, jenis, fd.get("ntpn") || null, rows[0].sumber_dana_id]
  );
  await q("UPDATE bku SET setor_id=$1 WHERE id = ANY($2::int[])", [s.id, rows.map((r) => r.id)]);
  await renumber(t.id);
  redirect("/penatausahaan/pajak?ok=1");
}

export default async function Pajak({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const rows = await q(
    `SELECT p.*, p.tanggal::text AS tgl, b.penerima, s.tanggal::text AS tgl_setor, s.ntpn AS ntpn_setor
     FROM bku p LEFT JOIN bku b ON b.id=p.parent_id LEFT JOIN bku s ON s.id=p.setor_id
     WHERE p.tahun_id=$1 AND p.jenis='pajak_pungut' ORDER BY p.tanggal, p.id`, [t.id]);
  const belum = rows.filter((r) => !r.setor_id);
  const rekap = {};
  for (const r of rows) {
    const x = (rekap[r.jenis_pajak] ||= { pungut: 0, setor: 0 });
    x.pungut += Number(r.nominal);
    if (r.setor_id) x.setor += Number(r.nominal);
  }

  return (
    <>
      <PageHeader title="Buku Pembantu Pajak" subtitle="PPN/PPh yang dipungut wajib segera disetor ke kas negara">
        <Link href="/cetak/pajak" target="_blank" className="btn-outline"><Printer size={16} /> Cetak</Link>
      </PageHeader>
      <div className="space-y-4">
        {sp?.ok && <Alert tone="green">Penyetoran pajak dicatat di BKU.</Alert>}
        {sp?.err && <Alert tone="red">Pilih minimal satu pajak yang belum disetor.</Alert>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Object.entries(rekap).map(([k, v]) => (
            <Stat key={k} label={k} value={rp(v.pungut)} hint={v.pungut - v.setor > 0 ? `Belum disetor ${rp(v.pungut - v.setor)}` : "Lunas disetor"} tone={v.pungut - v.setor > 0 ? "red" : "brand"} />
          ))}
        </div>

        {canEdit(me) && belum.length > 0 && (
          <Card title={`Setor Pajak (${belum.length} belum disetor)`}>
            <form action={setor} className="space-y-3">
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th></th><th>Tanggal</th><th>Bukti</th><th>Uraian</th><th>Jenis</th><th className="num">Nominal</th></tr></thead>
                  <tbody>{belum.map((r) => (
                    <tr key={r.id}>
                      <td><input type="checkbox" name="ids" value={r.id} defaultChecked className="h-4 w-4 accent-emerald-700" /></td>
                      <td className="whitespace-nowrap">{tgl(r.tgl)}</td><td className="text-xs">{r.no_bukti}</td><td>{r.uraian}</td><td>{r.jenis_pajak}</td><td className="num">{rp(r.nominal, false)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label="Tanggal setor"><input type="date" name="tanggal" defaultValue={today()} required className="input" /></Field>
                <Field label="NTPN"><input name="ntpn" className="input" placeholder="Nomor Transaksi Penerimaan Negara" /></Field>
                <div className="flex items-end"><button className="btn-primary">Catat Penyetoran</button></div>
              </div>
            </form>
          </Card>
        )}

        <Card title="Riwayat Pajak" bodyClass="overflow-x-auto">
          {rows.length === 0 ? <Empty>Belum ada pajak dipungut.</Empty> : (
            <table className="tbl">
              <thead><tr><th>Tanggal</th><th>Bukti</th><th>Uraian</th><th>Jenis</th><th className="num">Nominal</th><th>Setor</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{tgl(r.tgl)}</td><td className="text-xs">{r.no_bukti}</td>
                  <td><Link className="hover:text-brand-700" href={`/penatausahaan/bku/${r.parent_id}`}>{r.uraian}</Link></td>
                  <td>{r.jenis_pajak}</td><td className="num">{rp(r.nominal, false)}</td>
                  <td>{r.setor_id ? <Badge tone="green">{tgl(r.tgl_setor)} · {r.ntpn_setor || "tanpa NTPN"}</Badge> : <Badge tone="red">belum</Badge>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
