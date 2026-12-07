import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { BULAN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import BulanPicker from "@/components/BulanPicker";
import { angka, rp, tgl, terbilang } from "@/lib/format";

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const bulan = Number(sp?.bulan || 0);
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const all = await bkuDenganSaldo(t.id);
  const rows = bulan ? all.filter((r) => r.bulan === bulan) : all;
  const awal = bulan ? saldoAkhir(all, bulan - 1) : { total: 0, bank: 0, tunai: 0 };
  const akhir = saldoAkhir(all, bulan || 12);
  const debit = rows.reduce((a, b) => a + b.debit, 0), kredit = rows.reduce((a, b) => a + b.kredit, 0);
  const tAkhir = bulan ? new Date(t.tahun, bulan, 0) : new Date(t.tahun, 11, 31);
  const periode = bulan ? `Bulan ${BULAN[bulan - 1]} ${t.tahun}` : `Tahun ${t.tahun}`;
  return (
    <>
      <PrintBar title="Buku Kas Umum"><BulanPicker base="/cetak/bku" bulan={bulan} /></PrintBar>
      <div className="sheet landscape" style={{ fontSize: 11 }}>
        <Kop s={s} judul="BUKU KAS UMUM" sub={periode} />
        <Identitas s={s} t={t} extra={[["Bendahara", s.bendahara_nama]]} />
        <table className="lap">
          <thead><tr><th>No</th><th>Tanggal</th><th>Kode Kegiatan</th><th>Kode Rekening</th><th>No. Bukti</th><th>Uraian</th><th>Penerimaan (Debit)</th><th>Pengeluaran (Kredit)</th><th>Saldo</th></tr></thead>
          <tbody>
            {bulan > 0 && <tr><td /><td /><td /><td /><td /><td><i>Saldo bulan lalu</i></td><td className="r">{angka(awal.total)}</td><td /><td className="r">{angka(awal.total)}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="c">{r.no_urut}</td><td style={{ whiteSpace: "nowrap" }}>{tgl(r.tgl)}</td><td>{r.kegiatan_kode}</td><td>{r.rekening_kode}</td><td>{r.no_bukti}</td>
                <td>{r.uraian}</td><td className="r">{r.debit ? angka(r.debit) : ""}</td><td className="r">{r.kredit ? angka(r.kredit) : ""}</td><td className="r">{angka(r.saldo)}</td>
              </tr>
            ))}
            <tr><td colSpan={6} className="r"><b>Jumlah {bulan ? "bulan ini" : ""}</b></td><td className="r"><b>{angka(debit + (bulan ? awal.total : 0))}</b></td><td className="r"><b>{angka(kredit)}</b></td><td className="r"><b>{angka(akhir.total)}</b></td></tr>
          </tbody>
        </table>
        <p style={{ marginTop: 10, lineHeight: 1.6, textAlign: "justify" }}>
          Pada hari ini tanggal <b>{tgl(tAkhir)}</b> Buku Kas Umum ditutup dengan keadaan/posisi buku sebagai berikut:
          saldo BKU <b>{rp(akhir.total)}</b> (<i>{terbilang(akhir.total)}</i>), terdiri atas saldo bank <b>{rp(akhir.bank)}</b> dan saldo kas tunai <b>{rp(akhir.tunai)}</b>.
        </p>
        <Ttd kota={s.kota_ttd} tanggal={tAkhir} items={[{ atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }]} />
      </div>
    </>
  );
}
