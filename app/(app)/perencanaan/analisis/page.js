import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { denganTren, getAnalisis, getRkjm } from "@/lib/rencana-data";
import { ringkasTren, tulisSkor, urutIndikator } from "@/lib/rencana";
import { CAPAIAN } from "@/lib/tahapan";
import { PageHeader, Card, Alert, Badge, Empty } from "@/components/ui";
import AnalisisRapor from "@/components/AnalisisRapor";
import { ArrowRight, Printer } from "lucide-react";

const TAB = { prioritas: "Prioritas", rekomendasi: "Semua rekomendasi", indikator: "Indikator utama", sub: "Subindikator" };
const WARNA = { "-1": "text-red-700", 0: "text-slate-700", 1: "text-emerald-700" };
const NADA = { kurang: "red", sedang: "yellow", baik: "green", nihil: "slate" };

export default async function Analisis({ searchParams }) {
  await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const [rapor, rkjm] = await Promise.all([getAnalisis(t).then(denganTren), getRkjm(t.tahun)]);
  const rows = rapor.rows || [], rekom = rapor.rekomendasi || [];
  const tab = Object.hasOwn(TAB, sp?.tab || "") ? sp.tab : "prioritas";
  const diRkt = new Set((t.rkt?.rows || []).map((k) => k.rekom_id)), diRkjm = new Set((rkjm?.program || []).map((p) => p.kode));
  const jumlah = (c) => rows.filter((r) => r.capaian === c).length;
  const urut = urutIndikator(rows);
  // Kurang/Sedang tanpa rekomendasi justru mudah terlewat, jadi ikut ditampilkan sebagai prioritas.
  const baris = urut.flatMap((r) => {
    const punya = rekom.filter((x) => x.kode === r.kode);
    const pakai = punya.filter((x) => tab === "rekomendasi" || x.prioritas || r.capaian !== "baik");
    const dasar = { kode: r.kode, indikator: r.indikator, capaian: r.capaian, skor: r.skor };
    if (!punya.length) return r.capaian === "baik" || !r.kode ? [] : [{ ...dasar, id: "", akar: r.akar, benahi: "", sudah: diRkjm.has(r.kode) }];
    return pakai.map((x) => ({ ...dasar, id: x.id, akar: x.akar, benahi: x.benahi, sudah: diRkt.has(x.id) }));
  });
  const tabel = tab === "sub" ? rapor.sub || [] : rows;
  return (
    <>
      <PageHeader title="Hasil Analisis Rapor" subtitle={rows.length ? `Rapor Pendidikan ${rapor.tahun_rapor} · ${jumlah("kurang")} Kurang, ${jumlah("sedang")} Sedang, ${jumlah("baik")} Baik` : "Penghubung Rapor Pendidikan ke RKJM dan RKT"}>
        {rows.length > 0 && <>
          <Link href="/cetak/penyusunan?bagian=rapor" target="_blank" className="btn-outline"><Printer size={16} /> Cetak</Link>
          <Link href="/perencanaan/rkt" className="btn-outline">Buka RKT <ArrowRight size={16} /></Link>
        </>}
      </PageHeader>
      {!rows.length ? <Card><Empty>Unggah dulu Excel rapor di <Link href="/perencanaan/rapor" className="font-semibold text-brand-700 underline">Unggah Rapor</Link>.</Empty></Card> : (
        <Card>
          <nav aria-label="Bagian analisis" className="-mt-2 mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
            {Object.entries(TAB).map(([k, l]) => <Link key={k} href={`?tab=${k}`} aria-current={k === tab ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${k === tab ? "border-brand-700 text-brand-900" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{l}</Link>)}
          </nav>
          {!rapor.rekomendasi && <div className="mb-4"><Alert tone="yellow">Rekomendasi belum terbaca. Unggah ulang Excel rapor di <Link href="/perencanaan/rapor" className="font-semibold underline">Unggah Rapor</Link>.</Alert></div>}
          {tab === "prioritas" || tab === "rekomendasi" ? <AnalisisRapor key={tab} baris={baris} tahunId={t.id} /> : (
            <div className="overflow-x-auto">
              {rapor.tahun_tren.length < 3 && <p className="mb-3 text-sm text-slate-600">Untuk melihat tren lebih panjang, unggah rapor tahun-tahun sebelumnya di <Link href="/perencanaan/rapor" className="font-semibold text-brand-700 underline">Unggah Rapor</Link>.</p>}
              <table className="tbl">
                <thead><tr><th>Indikator</th><th>Capaian</th>{rapor.tahun_tren.map((th) => <th key={th} className="num">{th}</th>)}<th className="num">Perubahan</th><th>Catatan</th></tr></thead>
                <tbody>{tabel.map((r) => {
                  const x = ringkasTren(r.kode, r.tren);
                  return (
                    <tr key={`${r.kode}${r.indikator}`}>
                      <td className="min-w-52 text-slate-900">{r.kode} {r.indikator}</td>
                      <td><Badge tone={NADA[r.capaian]}>{CAPAIAN[r.capaian] || "-"}</Badge></td>
                      {rapor.tahun_tren.map((th) => <td key={th} className="num">{r.tren.find((v) => v.tahun === th)?.skor || "-"}</td>)}
                      <td className={`num font-medium ${WARNA[x.nada]}`}>{x.selisih === null ? "-" : `${x.selisih > 0 ? "+" : ""}${tulisSkor(x.selisih)}`}</td>
                      <td className="min-w-48 text-slate-600">{x.catatan}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
