import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { getAnalisis, getGuru, getRencana } from "@/lib/rencana-data";
import { PageHeader, Card, Alert, Empty } from "@/components/ui";
import RktForm from "@/components/RktForm";
import { ArrowRight, FileSpreadsheet, Printer } from "lucide-react";

export default async function Rkt({ searchParams }) {
  await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const [{ rkt, kelompok }, rapor, guru, ref] = await Promise.all([getRencana(t), getAnalisis(t), getGuru(), q("SELECT kode, sub_program, uraian FROM ref_kegiatan ORDER BY sub_program, kode")]);
  const kegiatan = kelompok.flatMap((p) => p.kegiatan);
  const belum = kegiatan.filter((k) => k.biaya && !k.telaah && !k.rkas).length;
  return (
    <>
      <PageHeader title={`Rencana Kerja Tahunan (RKT) ${t.tahun}`} subtitle={`${kegiatan.length} kegiatan, diturunkan dari program RKJM`}>
        {kegiatan.length > 0 && <>
          <a href="/api/rencana" className="btn-outline"><FileSpreadsheet size={16} /> Excel</a>
          <Link href="/cetak/rencana?bagian=rkt" target="_blank" className="btn-outline"><Printer size={16} /> Cetak RKT</Link>
          <Link href="/cetak/rencana" target="_blank" className="btn-outline"><Printer size={16} /> Dokumen lengkap</Link>
        </>}
      </PageHeader>
      <div className="space-y-4">
        {sp?.err === "tahun" && <Alert tone="red" title="Belum disimpan">Tahun anggaran aktif sudah berganti sejak halaman dibuka. Periksa tahunnya lalu isi kembali.</Alert>}
        {sp?.ok && <Alert tone="green">Tersimpan.</Alert>}
        {belum > 0 && <Alert tone="blue" title={`${belum} kegiatan berbiaya belum dianggarkan`}>Buka <Link href="/perencanaan/tahapan?langkah=telaah" className="font-semibold underline">Telaah kebutuhan</Link>, ambil kegiatannya dari RKT, lalu isi volume dan harga.</Alert>}
        <Card title="Kegiatan per program">
          {kelompok.length === 0
            ? <Empty>Belum ada program. Pilih dulu di <Link href="/perencanaan/analisis" className="font-semibold text-brand-700 underline">Hasil Analisis</Link> atau susun di <Link href="/perencanaan/rkjm" className="font-semibold text-brand-700 underline">RKJM</Link>.</Empty>
            : <RktForm key={`${t.id}-${JSON.stringify(rkt).length}-${kelompok.map((p) => p.id).join()}`} tahunId={t.id} tahun={t.tahun} guru={guru} rkt={{ tanggal: rkt.tanggal, catatan: rkt.catatan }} kelompok={kelompok} rekomendasi={rapor.rekomendasi || []} kegiatan={Object.entries(Object.groupBy(ref, (r) => r.sub_program || "Lainnya"))} />}
        </Card>
        {kegiatan.length > 0 && <Link href="/perencanaan/tahapan?langkah=telaah" className="btn-outline">Lanjut: Telaah kebutuhan <ArrowRight size={16} /></Link>}
      </div>
    </>
  );
}
