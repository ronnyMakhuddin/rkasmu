import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { denganTren, getGuru, getRkjm } from "@/lib/rencana-data";
import { tahunRkjm } from "@/lib/rencana";
import { PageHeader, Card, Alert } from "@/components/ui";
import RkjmForm from "@/components/RkjmForm";
import { ArrowRight, FileSpreadsheet, Printer } from "lucide-react";

const GAGAL = {
  tahun: "Tahun anggaran aktif sudah berganti sejak halaman dibuka. Periksa tahunnya lalu isi kembali.",
  periode: "Periode RKJM harus mencakup tahun anggaran aktif.",
  bentrok: "Periode ini bertumpuk dengan RKJM lain yang sudah tersimpan. Pilih tahun pertama yang lain.",
};

export default async function Rkjm({ searchParams }) {
  await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const [rkjm, guru] = await Promise.all([getRkjm(t.tahun), getGuru()]);
  const rapor = t.penyusunan?.rapor_data && await denganTren(t.penyusunan.rapor_data);
  const kurang = [!rkjm?.visi && "visi", !rkjm?.misi && "misi", !rkjm?.tujuan && "tujuan sekolah", !rkjm?.program?.length && "program"].filter(Boolean);
  const th = rkjm && tahunRkjm(rkjm.tahun_awal);
  return (
    <>
      <PageHeader title="Rencana Kerja Jangka Menengah (RKJM)" subtitle={th ? `Periode ${th[0]}–${th[3]} · ${rkjm.program.length} program` : "Rencana 4 tahun, dasar penyusunan RKT dan RKAS"}>
        {rkjm && <>
          <a href="/api/rencana" className="btn-outline"><FileSpreadsheet size={16} /> Excel</a>
          <Link href="/cetak/rencana?bagian=rkjm" target="_blank" className="btn-outline"><Printer size={16} /> Cetak RKJM</Link>
          <Link href="/cetak/rencana" target="_blank" className="btn-outline"><Printer size={16} /> Dokumen lengkap</Link>
        </>}
      </PageHeader>
      <div className="space-y-4">
        {GAGAL[sp?.err] && <Alert tone="red" title="Belum disimpan">{GAGAL[sp.err]}</Alert>}
        {sp?.ok && <Alert tone={kurang.length ? "yellow" : "green"}>Tersimpan.{kurang.length > 0 && ` Masih perlu diisi: ${kurang.join(", ")}.`}</Alert>}
        {!rapor?.rows?.length && <Alert tone="blue" title="Rapor Pendidikan belum diunggah">Unggah dulu di <Link href="/perencanaan/rapor" className="font-semibold underline">Unggah Rapor</Link> supaya program bisa dibuat dari capaian sekolah.</Alert>}
        <Card title="Isi RKJM"><RkjmForm key={`${t.id}-${rkjm?.updated_at?.valueOf?.() || 0}`} tahunId={t.id} rkjm={rkjm && { tahun_awal: rkjm.tahun_awal, visi: rkjm.visi, misi: rkjm.misi, tujuan: rkjm.tujuan, tanggal: rkjm.tanggal, tahun_rapor: rkjm.tahun_rapor, program: rkjm.program }} rapor={rapor && { rows: rapor.rows, tahun_rapor: rapor.tahun_rapor }} awal={t.tahun} guru={guru} /></Card>
        {rkjm?.program?.length > 0 && <Link href="/perencanaan/rkt" className="btn-outline">Lanjut: RKT {t.tahun} <ArrowRight size={16} /></Link>}
      </div>
    </>
  );
}
