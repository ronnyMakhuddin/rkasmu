import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ensureSchema } from "@/lib/setup";
import { getTahunAktif } from "@/lib/tahun";
import { PageHeader, Card, Badge, Empty } from "@/components/ui";
import UnggahRapor from "@/components/UnggahRapor";
import RiwayatRapor from "@/components/RiwayatRapor";
import { ArrowRight, FileSpreadsheet } from "lucide-react";

export default async function Rapor() {
  await requireUser();
  await ensureSchema();
  const t = await getTahunAktif();
  const berkas = await q(`SELECT id, nama, keterangan, to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI') AS waktu FROM penyusunan_berkas WHERE tahun_id=$1 AND jenis='rapor' ORDER BY id DESC`, [t.id]);
  const riwayat = await q("SELECT tahun, nama, jsonb_array_length(rows) AS jumlah FROM rapor_riwayat ORDER BY tahun DESC");
  const rapor = t.penyusunan?.rapor_data;
  const terisi = !!rapor?.rows?.length;
  return (
    <>
      <PageHeader title="Unggah Rapor" subtitle={terisi ? `Rapor Pendidikan ${rapor.tahun_rapor} dipakai untuk perencanaan ${t.tahun}` : `Langkah pertama perencanaan ${t.tahun}`}>
        {terisi && <Link href="/perencanaan/analisis" className="btn-outline">Hasil Analisis <ArrowRight size={16} /></Link>}
      </PageHeader>
      <div className="space-y-4">
        <UnggahRapor tahunId={t.id} terisi={terisi} dipakai={terisi ? Number(rapor.tahun_rapor) : 0} />
        <RiwayatRapor tahunId={t.id} riwayat={riwayat} dipakai={terisi ? Number(rapor.tahun_rapor) : 0} />
        <Card title={`File dasar perencanaan ${t.tahun}`}>
          {berkas.length === 0 ? <Empty>Belum ada rapor yang diunggah.</Empty> : (
            <ul className="divide-y divide-slate-100">
              {berkas.map((b, i) => (
                <li key={b.id} className="flex items-start gap-3 py-3 text-sm first:pt-0 last:pb-0">
                  <FileSpreadsheet size={18} className="mt-0.5 shrink-0 text-brand-700" />
                  <span className="min-w-0 flex-1"><a href={`/api/penyusunan/${b.id}`} className="break-words font-medium text-slate-900 underline">{b.nama}</a><span className="block text-xs tabular-nums text-slate-600">Diunggah {b.waktu} WIB</span></span>
                  {i === 0 && terisi && <Badge tone="green">Terbaru</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
