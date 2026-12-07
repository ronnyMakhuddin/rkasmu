import { q } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { KOMPONEN, BULAN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { angka } from "@/lib/format";

export default async function Page() {
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const rows = await q("SELECT komponen, bulan, sum(jumlah) total FROM rkas_item WHERE tahun_id=$1 GROUP BY 1,2", [t.id]);
  const m = {}; const tot = Array(12).fill(0);
  for (const r of rows) { (m[r.komponen || "-"] ||= Array(12).fill(0))[r.bulan - 1] += Number(r.total); tot[r.bulan - 1] += Number(r.total); }
  return (
    <>
      <PrintBar title="Anggaran Kas" />
      <div className="sheet landscape" style={{ fontSize: 10 }}>
        <Kop s={s} judul={`ANGGARAN KAS TAHUN ANGGARAN ${t.tahun}`} />
        <Identitas s={s} t={t} />
        <table className="lap">
          <thead><tr><th>Komponen</th>{BULAN.map((b) => <th key={b}>{b.slice(0, 3)}</th>)}<th>Jumlah</th></tr></thead>
          <tbody>
            {KOMPONEN.filter((k) => m[k.kode]).map((k) => (
              <tr key={k.kode}><td>{k.kode}. {k.nama}</td>{m[k.kode].map((v, i) => <td key={i} className="r">{v ? angka(v) : "-"}</td>)}<td className="r"><b>{angka(m[k.kode].reduce((a, b) => a + b, 0))}</b></td></tr>
            ))}
            <tr><td><b>Jumlah</b></td>{tot.map((v, i) => <td key={i} className="r"><b>{angka(v)}</b></td>)}<td className="r"><b>{angka(tot.reduce((a, b) => a + b, 0))}</b></td></tr>
            <tr><td><b>Tahap I / Tahap II</b></td><td colSpan={6} className="c"><b>{angka(tot.slice(0, 6).reduce((a, b) => a + b, 0))}</b></td><td colSpan={6} className="c"><b>{angka(tot.slice(6).reduce((a, b) => a + b, 0))}</b></td><td /></tr>
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={t.tanggal_pengesahan} items={[{ atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }]} />
      </div>
    </>
  );
}
