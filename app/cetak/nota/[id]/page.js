import { notFound } from "next/navigation";
import { getSekolah } from "@/lib/tahun";
import { getBkuFull } from "@/lib/cetak-data";
import { Nota } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";

export default async function Page({ params }) {
  const { id } = await params;
  const [s, b] = await Promise.all([getSekolah(), getBkuFull(id)]);
  if (!b) notFound();
  return (<><PrintBar title={`Nota ${b.no_bukti}`} /><Nota s={s} b={b} rincian={b.rincian} /></>);
}
