import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader, Card, Alert } from "@/components/ui";
import { Receipt, FileText, PackageCheck, Users, HandCoins, NotebookPen } from "lucide-react";

const T = [
  { j: "kwitansi", icon: Receipt, title: "Kwitansi", desc: "Kop sekolah, kode kegiatan/rekening, nominal & terbilang, kolom materai, ttd Kepsek–Bendahara–Penerima." },
  { j: "nota", icon: FileText, title: "Nota / Faktur Pembelian", desc: "Untuk toko/penyedia yang tidak memiliki nota sendiri: rincian barang, total, terbilang, ttd + stempel." },
  { j: "bast", icon: PackageCheck, title: "Berita Acara Serah Terima", desc: "BAST bernomor untuk setiap belanja modal/aset, lengkap dengan kode label." },
  { j: "daftar-hadir", icon: Users, title: "Daftar Hadir Kegiatan", desc: "Bukti pelaksanaan kegiatan; jumlah hadir harus sesuai konsumsi." },
  { j: "honor", icon: HandCoins, title: "Daftar Penerimaan Honor/Upah", desc: "Dengan NIK/NPWP, PPh 21, rekening penerima, dan tanda tangan." },
  { href: "/cetak/penyusunan", icon: NotebookPen, title: "Rapat Penyusunan RKAS", desc: "Undangan, daftar hadir (Kepsek, Tim BOSP, Komite, warga sekolah), notulen & lampiran foto — simpan untuk uji fisik auditor." },
  { href: "/perencanaan/kak", icon: PackageCheck, title: "KAK Perbaikan Bangunan", desc: "Kerangka Acuan Kerja perbaikan ringan (maks. Rp 17,4 juta) sesuai format Cabdin, ditandatangani Kepsek." },
  { j: "notulen", icon: NotebookPen, title: "Undangan & Notulen", desc: "Bukti perencanaan dan hasil rapat/kegiatan." },
];

export default async function Template() {
  await requireUser();
  return (
    <>
      <PageHeader title="Template Nota & Dokumen SPJ" subtitle="Template kosong siap cetak. Versi terisi otomatis tersedia di detail setiap transaksi BKU." />
      <div className="mb-4"><Alert tone="blue" title="Syarat kwitansi/nota yang sah (Materi SPJ & Aset 2026)">
        Asli (bukan fotokopi tanpa legalisir) · bertanggal sesuai transaksi · nominal angka = terbilang · nama jelas & tanda tangan penerima · stempel toko/vendor · tercantum status “LUNAS”. Belanja di atas Rp 5 juta memakai materai Rp10.000.
      </Alert></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {T.map((x) => {
          const Icon = x.icon;
          return (
            <Link key={x.j || x.href} href={x.href || `/cetak/template?jenis=${x.j}`} target={x.href?.startsWith("/perencanaan") ? undefined : "_blank"} className="card flex gap-3 p-4 transition hover:border-brand-600">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><Icon size={20} /></span>
              <div><p className="font-semibold text-slate-900">{x.title}</p><p className="text-xs text-slate-500">{x.desc}</p></div>
            </Link>
          );
        })}
      </div>
      <Card title="Template terisi otomatis" className="mt-4">
        <p className="text-sm text-slate-600">Buka <Link href="/penatausahaan/bku" className="text-brand-700 underline">Buku Kas Umum</Link>, pilih transaksi belanja, lalu cetak <b>Kwitansi</b>, <b>Nota</b>, <b>Bukti Pengeluaran Kas</b>, <b>BAST</b>, dan <b>Lembar Kendali SPJ</b>. Data sekolah, penerima, rincian barang, pajak, dan terbilang terisi otomatis. Cetak sekaligus per bulan dari menu <Link href="/pelaporan" className="text-brand-700 underline">Laporan</Link>.</p>
      </Card>
    </>
  );
}
