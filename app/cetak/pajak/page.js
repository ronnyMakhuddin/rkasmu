import { q } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { BULAN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import BulanPicker from "@/components/BulanPicker";
import { angka, tgl } from "@/lib/format";

const COLS = ["PPN", "PPh21", "PPh22", "PPh23", "PPh4(2)"];

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const bulan = Number(sp?.bulan || 0);
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const rows = await q(
    `SELECT *, tanggal::text AS tgl FROM bku WHERE tahun_id=$1 AND jenis IN ('pajak_pungut','pajak_setor')
     ${bulan ? "AND extract(month from tanggal)=$2" : ""} ORDER BY tanggal, COALESCE(parent_id,id), id`, bulan ? [t.id, bulan] : [t.id]);
  let saldo = 0;
  const sum = { masuk: Object.fromEntries(COLS.map((c) => [c, 0])), keluar: 0 };
  return (
    <>
      <PrintBar title="Buku Pembantu Pajak"><BulanPicker base="/cetak/pajak" bulan={bulan} /></PrintBar>
      <div className="sheet landscape" style={{ fontSize: 11 }}>
        <Kop s={s} judul="BUKU PEMBANTU PAJAK" sub={bulan ? `Bulan ${BULAN[bulan - 1]} ${t.tahun}` : `Tahun ${t.tahun}`} />
        <Identitas s={s} t={t} extra={[["NPWP Sekolah", s.npwp]]} />
        <table className="lap">
          <thead><tr><th rowSpan={2}>No BKU</th><th rowSpan={2}>Tanggal</th><th rowSpan={2}>No. Bukti</th><th rowSpan={2}>Uraian</th><th colSpan={5}>Penerimaan (Pungut/Potong)</th><th rowSpan={2}>Penyetoran</th><th rowSpan={2}>NTPN</th><th rowSpan={2}>Saldo</th></tr>
            <tr>{COLS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => {
              const n = Number(r.nominal);
              if (r.jenis === "pajak_pungut") { saldo += n; sum.masuk[r.jenis_pajak] = (sum.masuk[r.jenis_pajak] || 0) + n; } else { saldo -= n; sum.keluar += n; }
              return (
                <tr key={r.id}><td className="c">{r.no_urut}</td><td style={{ whiteSpace: "nowrap" }}>{tgl(r.tgl)}</td><td>{r.no_bukti}</td><td>{r.uraian}</td>
                  {COLS.map((c) => <td key={c} className="r">{r.jenis === "pajak_pungut" && r.jenis_pajak === c ? angka(n) : ""}</td>)}
                  <td className="r">{r.jenis === "pajak_setor" ? angka(n) : ""}</td><td>{r.ntpn || ""}</td><td className="r">{angka(saldo)}</td></tr>
              );
            })}
            <tr><td colSpan={4} className="r"><b>Jumlah</b></td>{COLS.map((c) => <td key={c} className="r"><b>{angka(sum.masuk[c])}</b></td>)}<td className="r"><b>{angka(sum.keluar)}</b></td><td /><td className="r"><b>{angka(saldo)}</b></td></tr>
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={bulan ? new Date(t.tahun, bulan, 0) : new Date(t.tahun, 11, 31)} items={[{ atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }]} />
      </div>
    </>
  );
}
