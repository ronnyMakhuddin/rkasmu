import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTahunAktif, getSumberDana } from "@/lib/tahun";
import { PageHeader, Alert } from "@/components/ui";
import ImportRkas from "@/components/ImportRkas";
import { ArrowLeft } from "lucide-react";

export const maxDuration = 60;

export default async function ImportRkasPage() {
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const sumber = await getSumberDana(t.id);
  return (
    <>
      <PageHeader title="Import RKAS dari Excel" subtitle={`Tahun Anggaran ${t.tahun} · Versi ${t.versi}`}>
        <Link href="/perencanaan/rkas" className="btn-outline"><ArrowLeft size={16} /> Penyusunan RKAS</Link>
      </PageHeader>
      {t.status_rkas !== "draft" ? (
        <Alert tone="red">RKAS sedang diajukan/disahkan dan terkunci. Buat revisi untuk mengubah.</Alert>
      ) : sumber.length === 0 ? (
        <Alert tone="yellow" title="Isi pagu terlebih dahulu">Tambahkan sumber dana di menu <Link className="underline" href="/perencanaan/sumber-dana">Pagu & Sumber Dana</Link>, supaya pilihannya muncul di template.</Alert>
      ) : <ImportRkas />}
    </>
  );
}
