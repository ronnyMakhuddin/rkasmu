import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { BULAN } from "@/lib/constants";
import { tgl } from "@/lib/format";
import { PageHeader, Card, Alert } from "@/components/ui";
import { FileBarChart, BookOpen, Landmark, Banknote, Receipt, ClipboardList, CalendarRange, Boxes, FileCheck2, Tags } from "lucide-react";

const L = ({ href, icon: Icon, title, desc }) => (
  <Link href={href} target="_blank" className="card flex gap-3 p-4 transition hover:border-brand-600">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon size={20} /></span>
    <div><p className="font-semibold text-slate-900">{title}</p><p className="text-xs text-slate-500">{desc}</p></div>
  </Link>
);

export default async function Pelaporan() {
  await requireUser();
  const t = await getTahunAktif();
  return (
    <>
      <PageHeader title="Pelaporan" subtitle={`Laporan siap cetak / simpan PDF · TA ${t.tahun}`} />
      <div className="mb-4"><Alert tone="blue" title="Jadwal pelaporan (Permendikdasmen 8/2026 Pasal 56–59)">
        Realisasi Tahap I paling lambat {tgl(`${t.tahun}-07-31`)} (min. 50% dana tahap I terealisasi sebagai syarat penyaluran tahap II). Realisasi tahunan (realisasi, sisa dana, hasil pengadaan) paling lambat {tgl(`${t.tahun + 1}-01-31`)}. Terlambat: pemotongan 2–4% penyaluran berikutnya. Laporan resmi tetap diunggah melalui aplikasi Kementerian (ARKAS/BOSP).
      </Alert></div>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Laporan Realisasi</h2>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <L href="/cetak/realisasi?p=tahap1" icon={FileBarChart} title="Realisasi Tahap I" desc="Penerimaan, realisasi per komponen, sisa dana, pengadaan, SPTJM" />
        <L href="/cetak/realisasi?p=tahap2" icon={FileBarChart} title="Realisasi Tahap II" desc="Periode Juli–Desember" />
        <L href="/cetak/realisasi?p=tahunan" icon={FileBarChart} title="Realisasi Tahunan" desc="Laporan keseluruhan + sisa dana + hasil pengadaan barang/jasa" />
      </div>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Perencanaan</h2>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <L href="/cetak/rencana" icon={FileBarChart} title="Dokumen Perencanaan Lengkap" desc="Cover, lembar pengesahan, Rapor Pendidikan, RKJM, RKT, dan RKAS" />
        <L href="/cetak/rencana?bagian=rkjm" icon={ClipboardList} title="RKJM" desc="Visi, misi, tujuan, dan target program 4 tahun" />
        <L href="/cetak/rencana?bagian=rkt" icon={ClipboardList} title="RKT" desc="Masalah, akar masalah, kegiatan benahi, dan anggarannya" />
        <L href="/cetak/rkas" icon={ClipboardList} title="Dokumen RKAS" desc="Penerimaan & rincian belanja per komponen, lembar pengesahan" />
        <L href="/cetak/anggaran-kas" icon={CalendarRange} title="Anggaran Kas" desc="Rencana per bulan dan per tahap" />
        <L href="/cetak/penyusunan" icon={ClipboardList} title="Rapat Penyusunan RKAS" desc="Undangan, daftar hadir, notulen & lembar foto" />
      </div>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Penatausahaan (bulanan)</h2>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <L href="/cetak/bku" icon={BookOpen} title="Buku Kas Umum" desc="Dengan penutupan kas akhir periode" />
        <L href="/cetak/pembantu?jenis=bank" icon={Landmark} title="Buku Pembantu Bank" desc="Mutasi rekening BOS" />
        <L href="/cetak/pembantu?jenis=tunai" icon={Banknote} title="Buku Pembantu Kas Tunai" desc="Kontrol batas Rp 5 juta" />
        <L href="/cetak/pajak" icon={Receipt} title="Buku Pembantu Pajak" desc="PPN, PPh 21/22/23/4(2) dipungut & disetor" />
        <L href="/cetak/rekonsiliasi" icon={Landmark} title="Berita Acara Rekonsiliasi" desc="BKU vs rekening koran" />
      </div>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">SPJ & Aset</h2>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <L href="/cetak/rekap-spj" icon={FileCheck2} title="Rekap Kelengkapan SPJ" desc="Dokumen yang masih kurang per transaksi" />
        <L href="/cetak/aset" icon={Boxes} title="Buku Inventaris Aset" desc="Daftar aset, BAST, nilai, lokasi, kondisi" />
        <L href="/cetak/label-aset" icon={Tags} title="Label Aset" desc="Stiker kode inventaris" />
      </div>

      <Card title="Cetak Kwitansi & Nota per Bulan (berkas SPJ)">
        <div className="flex flex-wrap gap-1.5">
          {BULAN.map((b, i) => <Link key={b} target="_blank" href={`/cetak/kwitansi-bulan?bulan=${i + 1}&nota=1`} className="btn-outline btn-sm">{b}</Link>)}
        </div>
      </Card>
    </>
  );
}
