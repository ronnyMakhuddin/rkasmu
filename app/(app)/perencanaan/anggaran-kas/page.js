import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { KOMPONEN } from "@/lib/constants";
import { rp } from "@/lib/format";
import { PageHeader, Card, Stat } from "@/components/ui";
import { Printer } from "lucide-react";

const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function AnggaranKas() {
  await requireUser();
  const t = await getTahunAktif();
  const rows = await q("SELECT komponen, bulan, sum(jumlah) AS total FROM rkas_item WHERE tahun_id=$1 GROUP BY 1,2", [t.id]);
  const tahap = await q(`SELECT r.tahap, sum(r.jumlah) AS rencana FROM rkas_item r WHERE r.tahun_id=$1 GROUP BY 1`, [t.id]);
  const pagu = await q("SELECT sum(pagu_tahap1) t1, sum(pagu_tahap2) t2 FROM sumber_dana WHERE tahun_id=$1", [t.id]);
  const m = {};
  const perBulan = Array(12).fill(0);
  for (const r of rows) {
    (m[r.komponen || "-"] ||= Array(12).fill(0))[r.bulan - 1] += Number(r.total);
    perBulan[r.bulan - 1] += Number(r.total);
  }
  const t1 = Number(tahap.find((x) => x.tahap === 1)?.rencana || 0), t2 = Number(tahap.find((x) => x.tahap === 2)?.rencana || 0);

  return (
    <>
      <PageHeader title="Anggaran Kas" subtitle={`Rencana penarikan dan penggunaan dana per bulan · TA ${t.tahun}`}>
        <Link href="/cetak/anggaran-kas" target="_blank" className="btn-outline"><Printer size={16} /> Cetak</Link>
      </PageHeader>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <Stat label="Rencana Tahap I (Jan–Jun)" value={rp(t1)} hint={`Pagu tahap I ${rp(pagu[0]?.t1)}`} tone="brand" />
        <Stat label="Rencana Tahap II (Jul–Des)" value={rp(t2)} hint={`Pagu tahap II ${rp(pagu[0]?.t2)}`} tone="gold" />
      </div>
      <Card title="Matriks Komponen × Bulan" bodyClass="overflow-x-auto">
        <table className="tbl text-xs">
          <thead><tr><th>Komponen</th>{BLN.map((b) => <th key={b} className="num">{b}</th>)}<th className="num">Total</th></tr></thead>
          <tbody>
            {KOMPONEN.filter((k) => m[k.kode]).map((k) => (
              <tr key={k.kode}>
                <td className="min-w-48">{k.kode}. {k.nama}</td>
                {m[k.kode].map((v, i) => <td key={i} className="num">{v ? rp(v, false) : "-"}</td>)}
                <td className="num font-semibold">{rp(m[k.kode].reduce((a, b) => a + b, 0), false)}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td>Total</td>{perBulan.map((v, i) => <td key={i} className="num">{rp(v, false)}</td>)}
              <td className="num">{rp(perBulan.reduce((a, b) => a + b, 0), false)}</td>
            </tr>
          </tbody>
        </table>
      </Card>
    </>
  );
}
