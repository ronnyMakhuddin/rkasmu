import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { daftarSpj } from "@/lib/spj";
import { rp, tgl } from "@/lib/format";
import { PageHeader, Card, Badge, Empty, Stat, Alert } from "@/components/ui";
import { FileCheck2, FileWarning, ShieldCheck, Printer } from "lucide-react";

export default async function Spj({ searchParams }) {
  await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const all = await daftarSpj(t.id);
  const rows = sp?.f === "kurang" ? all.filter((r) => r.st.persen < 100) : sp?.f === "verif" ? all.filter((r) => !r.st.verifikasi) : all;
  const lengkap = all.filter((r) => r.st.persen === 100).length;
  const verif = all.filter((r) => r.st.verifikasi).length;
  return (
    <>
      <PageHeader title="Kelengkapan SPJ Fisik" subtitle="Bukti nyata penggunaan dana: kwitansi, nota, BAST, foto, SK, daftar hadir, identitas penerima, pajak">
        <Link href="/cetak/rekap-spj" target="_blank" className="btn-outline"><Printer size={16} /> Cetak Rekap</Link>
      </PageHeader>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Transaksi belanja" value={all.length} icon={FileCheck2} />
        <Stat label="SPJ lengkap" value={`${lengkap} / ${all.length}`} icon={FileWarning} tone={lengkap === all.length ? "brand" : "red"} />
        <Stat label="Diverifikasi Kepsek" value={`${verif} / ${all.length}`} icon={ShieldCheck} tone="gold" />
      </div>
      <div className="mb-4"><Alert tone="blue">Temuan umum: kwitansi tanpa tanda tangan/stempel/tanggal lunas, BAST kosong, foto hanya kardus, honor tanpa KTP/NPWP, MoU kedaluwarsa. Centang hanya bila dokumen asli sudah ada di berkas SPJ.</Alert></div>
      <div className="mb-3 flex gap-1.5">
        <Link href="/spj" className={`btn-sm ${!sp?.f ? "btn-primary" : "btn-outline"}`}>Semua</Link>
        <Link href="?f=kurang" className={`btn-sm ${sp?.f === "kurang" ? "btn-primary" : "btn-outline"}`}>Belum lengkap</Link>
        <Link href="?f=verif" className={`btn-sm ${sp?.f === "verif" ? "btn-primary" : "btn-outline"}`}>Belum diverifikasi</Link>
      </div>
      <Card bodyClass="overflow-x-auto">
        {rows.length === 0 ? <Empty>Tidak ada data.</Empty> : (
          <table className="tbl">
            <thead><tr><th>No BKU</th><th>Tanggal</th><th>Uraian</th><th className="num">Nominal</th><th>Kelengkapan</th><th>Kurang</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}>
                <td>{r.no_urut}</td><td className="whitespace-nowrap">{tgl(r.tgl)}</td>
                <td><Link href={`/penatausahaan/bku/${r.id}`} className="font-medium hover:text-brand-700">{r.uraian}</Link><p className="text-xs text-slate-400">{r.no_bukti} · {r.blok}</p></td>
                <td className="num">{rp(r.nominal, false)}</td>
                <td className="whitespace-nowrap">
                  <div className="h-2 w-24 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${r.st.persen === 100 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${r.st.persen}%` }} /></div>
                  <span className="text-xs">{r.st.lengkap}/{r.st.total}</span> {r.st.verifikasi && <Badge tone="green">verif</Badge>}
                </td>
                <td className="text-xs text-red-600">{r.st.wajib.filter((d) => !r.spj?.[d.key]).map((d) => d.label.split(/[:(]/)[0]).join("; ")}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
    </>
  );
}
