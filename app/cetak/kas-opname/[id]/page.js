import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { getSekolah } from "@/lib/tahun";
import { PECAHAN } from "@/lib/pecahan";
import { Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { rp, angka, tgl, terbilang } from "@/lib/format";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default async function Page({ params }) {
  const { id } = await params;
  const [s, k] = await Promise.all([getSekolah(), one("SELECT *, tanggal::text AS tgl FROM kas_opname WHERE id=$1", [Number(id)])]);
  if (!k) notFound();
  const d = new Date(k.tgl + "T00:00:00");
  const selisih = Number(k.saldo_fisik) - Number(k.saldo_buku);
  return (
    <>
      <PrintBar title="Berita Acara Pemeriksaan Kas" />
      <div className="sheet">
        <Kop s={s} judul="BERITA ACARA PEMERIKSAAN KAS DAN REGISTER PENUTUPAN KAS" />
        <p style={{ lineHeight: 1.6, textAlign: "justify" }}>
          Pada hari ini <b>{HARI[d.getDay()]}</b> tanggal <b>{tgl(k.tgl)}</b>, kami selaku Kepala Sekolah telah melakukan pemeriksaan kas terhadap Bendahara BOS <b>{s.bendahara_nama || "........"}</b> dengan hasil sebagai berikut:
        </p>
        <table className="lap" style={{ width: "70%" }}>
          <thead><tr><th>Uang Kertas/Logam</th><th>Jumlah</th><th>Nilai (Rp)</th></tr></thead>
          <tbody>
            {PECAHAN.map((p) => {
              const n = Number(k.pecahan?.[p] || 0);
              return <tr key={p}><td>Rp {angka(p)}</td><td className="c">{n || "-"}</td><td className="r">{n ? angka(n * p) : "-"}</td></tr>;
            })}
            <tr><td colSpan={2}><b>Jumlah uang tunai (fisik)</b></td><td className="r"><b>{angka(k.saldo_fisik)}</b></td></tr>
          </tbody>
        </table>
        <table style={{ marginTop: 10, lineHeight: 1.7 }}><tbody>
          <tr><td style={{ width: 260 }}>A. Saldo kas tunai menurut BKU</td><td>: {rp(k.saldo_buku)}</td></tr>
          <tr><td>B. Saldo bank menurut BKU</td><td>: {rp(k.saldo_bank)}</td></tr>
          <tr><td>C. Jumlah saldo menurut buku (A+B)</td><td>: {rp(Number(k.saldo_buku) + Number(k.saldo_bank))}</td></tr>
          <tr><td>D. Uang tunai menurut pemeriksaan</td><td>: {rp(k.saldo_fisik)}</td></tr>
          <tr><td>E. Selisih (D − A)</td><td>: <b>{rp(selisih)}</b></td></tr>
        </tbody></table>
        <p>Terbilang saldo kas tunai: <i>{terbilang(k.saldo_fisik)}</i></p>
        <p>Penjelasan selisih / catatan: {k.catatan || (selisih === 0 ? "Tidak ada selisih." : "............................................................")}</p>
        {Number(k.saldo_buku) > Number(s.batas_kas_tunai || 5000000) && <p><b>Catatan:</b> saldo kas tunai melebihi batas {rp(s.batas_kas_tunai || 5000000)} dan wajib disetorkan ke rekening bank sekolah.</p>}
        <Ttd kota={s.kota_ttd} tanggal={k.tgl} items={[
          { atas: "Yang diperiksa,", jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" },
          { atas: "Yang memeriksa,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
        ]} />
      </div>
    </>
  );
}
