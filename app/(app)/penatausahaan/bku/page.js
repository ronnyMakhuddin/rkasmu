import Link from "next/link";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif, getSekolah } from "@/lib/tahun";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { BULAN, JENIS_BKU } from "@/lib/constants";
import { rp, tgl } from "@/lib/format";
import { PageHeader, Card, Stat, Empty, Alert, Badge } from "@/components/ui";
import { Plus, Printer, Landmark, Banknote, Wallet } from "lucide-react";

export default async function Bku({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const s = await getSekolah();
  const all = await bkuDenganSaldo(t.id);
  const bulan = sp?.bulan ? Number(sp.bulan) : 0;
  const rows = bulan ? all.filter((r) => r.bulan === bulan) : all;
  const sal = saldoAkhir(all, bulan || 12);
  const batas = Number(s.batas_kas_tunai || 5000000);
  const lewatBatas = all.filter((r) => r.saldo_tunai > batas);
  const awal = bulan ? saldoAkhir(all, bulan - 1) : { total: 0 };
  const debit = rows.reduce((a, b) => a + b.debit, 0), kredit = rows.reduce((a, b) => a + b.kredit, 0);

  return (
    <>
      <PageHeader title="Buku Kas Umum (BKU)" subtitle={`Pencatatan kronologis seluruh penerimaan & pengeluaran · TA ${t.tahun}`}>
        <Link href={`/cetak/bku${bulan ? `?bulan=${bulan}` : ""}`} target="_blank" className="btn-outline"><Printer size={16} /> Cetak BKU</Link>
        {canEdit(me) && <Link href="/penatausahaan/bku/baru" className="btn-primary"><Plus size={16} /> Catat Transaksi</Link>}
      </PageHeader>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Saldo Bank" value={rp(sal.bank)} icon={Landmark} tone="brand" />
        <Stat label="Saldo Kas Tunai" value={rp(sal.tunai)} hint={`Batas ${rp(batas)}`} icon={Banknote} tone={sal.tunai > batas ? "red" : "gold"} />
        <Stat label="Saldo BKU" value={rp(sal.total)} icon={Wallet} />
      </div>

      {sp?.ok && <div className="mb-4"><Alert tone="green">Transaksi tersimpan dan nomor BKU diurutkan ulang otomatis.</Alert></div>}
      {lewatBatas.length > 0 && (
        <div className="mb-4"><Alert tone="red" title="Saldo kas tunai pernah melebihi batas">{lewatBatas.length} posisi transaksi dengan saldo tunai di atas {rp(batas)} (mis. {tgl(lewatBatas[0].tgl)}). Setorkan kelebihan ke rekening bank.</Alert></div>
      )}

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Link href="/penatausahaan/bku" className={`btn-sm ${!bulan ? "btn-primary" : "btn-outline"}`}>Semua</Link>
        {BULAN.map((b, i) => (
          <Link key={b} href={`?bulan=${i + 1}`} className={`btn-sm ${bulan === i + 1 ? "btn-primary" : "btn-outline"}`}>{b.slice(0, 3)}</Link>
        ))}
      </div>

      <Card bodyClass="overflow-x-auto">
        {rows.length === 0 ? <Empty>Belum ada transaksi{bulan ? ` pada ${BULAN[bulan - 1]}` : ""}.</Empty> : (
          <table className="tbl">
            <thead><tr><th>No</th><th>Tanggal</th><th>Bukti</th><th>Uraian</th><th>Kode</th><th className="num">Debit</th><th className="num">Kredit</th><th className="num">Saldo</th></tr></thead>
            <tbody>
              {bulan > 0 && <tr><td /><td /><td /><td className="italic text-slate-500">Saldo awal {BULAN[bulan - 1]}</td><td /><td /><td /><td className="num">{rp(awal.total, false)}</td></tr>}
              {rows.map((r) => {
                const link = r.jenis === "pajak_pungut" ? r.parent_id : r.id;
                return (
                  <tr key={r.id} className={r.parent_id ? "text-slate-500" : ""}>
                    <td className="tabular-nums">{r.no_urut}</td>
                    <td className="whitespace-nowrap">{tgl(r.tgl)}</td>
                    <td className="whitespace-nowrap text-xs">{r.no_bukti}</td>
                    <td>
                      <Link href={`/penatausahaan/bku/${link}`} className="font-medium text-slate-900 hover:text-brand-700">{r.uraian}</Link>
                      <div className="mt-0.5 flex gap-1">
                        <Badge tone={r.media === "tunai" ? "yellow" : "blue"}>{r.media}</Badge>
                        <span className="text-[11px] text-slate-400">{JENIS_BKU[r.jenis]?.label}</span>
                      </div>
                    </td>
                    <td className="text-xs">{r.kegiatan_kode}<br />{r.rekening_kode}</td>
                    <td className="num">{r.debit ? rp(r.debit, false) : ""}</td>
                    <td className="num">{r.kredit ? rp(r.kredit, false) : ""}</td>
                    <td className="num font-medium">{rp(r.saldo, false)}</td>
                  </tr>
                );
              })}
              <tr className="font-bold"><td colSpan={5}>Jumlah</td><td className="num">{rp(debit, false)}</td><td className="num">{rp(kredit, false)}</td><td className="num">{rp(sal.total, false)}</td></tr>
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
