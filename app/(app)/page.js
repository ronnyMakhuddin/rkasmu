import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getTahunAktif, getSekolah } from "@/lib/tahun";
import { validasiRkas } from "@/lib/validasi";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { realisasiItem, rekapKomponen, penerimaan } from "@/lib/realisasi";
import { daftarSpj } from "@/lib/spj";
import { KOMPONEN } from "@/lib/constants";
import { rp, tgl } from "@/lib/format";
import { PageHeader, Card, Stat, Alert, Badge } from "@/components/ui";
import { Wallet, ClipboardList, TrendingUp, Landmark, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";

export default async function Dashboard({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const s = await getSekolah();
  const [val, rows, items, terima, spj, pajak, aset, rekon] = await Promise.all([
    validasiRkas(t.id, s, t), bkuDenganSaldo(t.id), realisasiItem(t.id), penerimaan(t.id), daftarSpj(t.id),
    q("SELECT count(*)::int n, COALESCE(sum(nominal),0) total FROM bku WHERE tahun_id=$1 AND jenis='pajak_pungut' AND setor_id IS NULL", [t.id]),
    q("SELECT count(*) FILTER (WHERE NOT sudah_label)::int tl, count(*) FILTER (WHERE NOT sudah_foto)::int tf FROM aset WHERE tahun_id=$1", [t.id]),
    q("SELECT bulan FROM rekonsiliasi WHERE tahun_id=$1", [t.id]),
  ]);
  const sal = saldoAkhir(rows);
  const komp = rekapKomponen(items);
  const realisasi = items.reduce((a, b) => a + Number(b.realisasi), 0);
  const diterima = terima.reduce((a, b) => a + Number(b.diterima), 0);
  const batas = Number(s.batas_kas_tunai || 5000000);
  const spjKurang = spj.filter((x) => x.st.persen < 100).length;
  const now = new Date();
  const bulanLalu = now.getFullYear() === t.tahun ? now.getMonth() : now.getFullYear() > t.tahun ? 12 : 0;
  const belumRekon = Array.from({ length: bulanLalu }, (_, i) => i + 1).filter((b) => !rekon.find((r) => r.bulan === b) && rows.some((r) => r.bulan <= b));

  const peringatan = [];
  val.cek.filter((c) => !c.ok).forEach((c) => peringatan.push({ tone: "yellow", text: `RKAS: ${c.label} (${c.nilai})`, href: "/perencanaan/rkas" }));
  if (sal.tunai > batas) peringatan.push({ tone: "red", text: `Saldo kas tunai ${rp(sal.tunai)} melebihi batas ${rp(batas)}. Setorkan kelebihan ke bank.`, href: "/penatausahaan/bku" });
  if (pajak[0].n > 0) peringatan.push({ tone: "red", text: `${pajak[0].n} pajak dipungut senilai ${rp(pajak[0].total)} belum disetor ke kas negara.`, href: "/penatausahaan/pajak" });
  if (spjKurang > 0) peringatan.push({ tone: "yellow", text: `${spjKurang} transaksi belanja dengan SPJ fisik belum lengkap.`, href: "/spj?f=kurang" });
  if (aset[0].tl + aset[0].tf > 0) peringatan.push({ tone: "yellow", text: `Aset: ${aset[0].tl} belum dilabel, ${aset[0].tf} belum difoto.`, href: "/aset" });
  if (belumRekon.length) peringatan.push({ tone: "yellow", text: `Rekonsiliasi bank belum diisi untuk bulan ke-${belumRekon.join(", ")}.`, href: "/penatausahaan/rekonsiliasi" });

  const LANGKAH = [
    { n: 1, judul: "Perencanaan", isi: "Pagu, RKAS, pengesahan", href: "/perencanaan/rkas", done: t.status_rkas === "disahkan" },
    { n: 2, judul: "Penatausahaan", isi: "BKU, pajak, rekonsiliasi", href: "/penatausahaan/bku", done: rows.length > 0 },
    { n: 3, judul: "Pertanggungjawaban", isi: "SPJ fisik, aset & BAST", href: "/spj", done: spj.length > 0 && spjKurang === 0 },
    { n: 4, judul: "Pelaporan", isi: "Realisasi tahap I & tahunan", href: "/pelaporan", done: false },
  ];

  return (
    <>
      <PageHeader title={`Assalamu'alaikum, ${me.nama}`} subtitle={`${s.nama || "SMK Mambaul Ulum"} · Tahun Anggaran ${t.tahun} · RKAS ${t.status_rkas}`} />
      {sp?.err === "akses" && <div className="mb-4"><Alert tone="red">Anda tidak memiliki akses ke halaman tersebut.</Alert></div>}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LANGKAH.map((l) => (
          <Link key={l.n} href={l.href} className="card group flex items-center gap-3 p-4 transition hover:border-brand-600">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${l.done ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-600"}`}>
              {l.done ? <CheckCircle2 size={18} /> : l.n}
            </span>
            <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{l.judul}</p><p className="truncate text-xs text-slate-500">{l.isi}</p></div>
            <ArrowRight size={16} className="text-slate-300 group-hover:text-brand-700" />
          </Link>
        ))}
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Pagu" value={rp(val.totalPagu)} hint={`Diterima ${rp(diterima)}`} icon={Wallet} tone="brand" />
        <Stat label="Total RKAS" value={rp(val.totalRkas)} hint={`${items.length} rincian belanja`} icon={ClipboardList} tone="blue" />
        <Stat label="Realisasi Belanja" value={rp(realisasi)} hint={`${val.totalRkas ? ((realisasi / val.totalRkas) * 100).toFixed(1) : 0}% dari RKAS`} icon={TrendingUp} tone="gold" />
        <Stat label="Saldo Kas" value={rp(sal.total)} hint={`Bank ${rp(sal.bank)} · Tunai ${rp(sal.tunai)}`} icon={Landmark} tone={sal.tunai > batas ? "red" : "slate"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Realisasi per Komponen" className="lg:col-span-3">
          <div className="space-y-3">
            {KOMPONEN.filter((k) => komp[k.kode]).map((k) => {
              const x = komp[k.kode];
              const p = x.anggaran ? Math.min(100, (x.realisasi / x.anggaran) * 100) : 0;
              return (
                <div key={k.kode}>
                  <div className="flex justify-between text-xs"><span className="font-medium text-slate-700">{k.kode}. {k.nama}</span><span className="tabular-nums text-slate-500">{rp(x.realisasi, false)} / {rp(x.anggaran, false)}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${p}%` }} /></div>
                </div>
              );
            })}
            {Object.keys(komp).length === 0 && <p className="text-sm text-slate-400">Belum ada RKAS.</p>}
          </div>
        </Card>
        <Card title="Perlu Perhatian" className="lg:col-span-2" action={peringatan.length === 0 && <Badge tone="green">aman</Badge>}>
          <ul className="space-y-2">
            {peringatan.length === 0 && <li className="text-sm text-slate-500">Tidak ada temuan. Pertahankan tertib administrasi.</li>}
            {peringatan.map((p, i) => (
              <li key={i}>
                <Link href={p.href} className={`flex gap-2 rounded-lg p-2 text-sm hover:bg-slate-50 ${p.tone === "red" ? "text-red-700" : "text-amber-800"}`}>
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />{p.text}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Batas waktu pelaporan (Pasal 56)</p>
            <p>Realisasi Tahap I: {tgl(`${t.tahun}-07-31`)} (min. 50% terealisasi untuk penyaluran tahap II)</p>
            <p>Realisasi tahunan: {tgl(`${t.tahun + 1}-01-31`)}</p>
            <p className="mt-1 text-slate-500">Keterlambatan: potongan 2–4% penyaluran tahap berikutnya.</p>
          </div>
        </Card>
      </div>
    </>
  );
}
