import Link from "next/link";
import { q } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { realisasiItem, rekapKomponen, penerimaan } from "@/lib/realisasi";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { KOMPONEN, BULAN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { angka, rp, terbilang, tgl } from "@/lib/format";

function periodeOf(p, tahun) {
  if (p === "tahap1") return { label: `Tahap I (1 Januari – 30 Juni ${tahun})`, dari: `${tahun}-01-01`, sampai: `${tahun}-06-30`, bln: 6 };
  if (p === "tahap2") return { label: `Tahap II (1 Juli – 31 Desember ${tahun})`, dari: `${tahun}-07-01`, sampai: `${tahun}-12-31`, bln: 12 };
  if (/^b\d+$/.test(p || "")) {
    const b = Number(p.slice(1)); const last = new Date(tahun, b, 0).getDate();
    return { label: `Bulan ${BULAN[b - 1]} ${tahun}`, dari: `${tahun}-${String(b).padStart(2, "0")}-01`, sampai: `${tahun}-${String(b).padStart(2, "0")}-${last}`, bln: b };
  }
  return { label: `Tahun Anggaran ${tahun} (1 Januari – 31 Desember)`, dari: `${tahun}-01-01`, sampai: `${tahun}-12-31`, bln: 12 };
}

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const per = periodeOf(sp?.p, t.tahun);
  const [itemsP, itemsS, terima, rows, pajakBelum, pengadaan] = await Promise.all([
    realisasiItem(t.id, { dari: per.dari, sampai: per.sampai }),
    realisasiItem(t.id, { sampai: per.sampai }),
    penerimaan(t.id, per.sampai),
    bkuDenganSaldo(t.id),
    q("SELECT COALESCE(sum(nominal),0) n FROM bku WHERE tahun_id=$1 AND jenis='pajak_pungut' AND (setor_id IS NULL OR (SELECT tanggal FROM bku s WHERE s.id=bku.setor_id) > $2::date) AND tanggal <= $2::date", [t.id, per.sampai]),
    q(`SELECT b.*, b.tanggal::text AS tgl, r.nama AS rekening_nama FROM bku b LEFT JOIN ref_rekening r ON r.kode=b.rekening_kode
       WHERE b.tahun_id=$1 AND b.jenis='pengeluaran' AND b.tanggal BETWEEN $2::date AND $3::date ORDER BY b.tanggal, b.id`, [t.id, per.dari, per.sampai]),
  ]);
  const kp = rekapKomponen(itemsP), ks = rekapKomponen(itemsS);
  const sal = saldoAkhir(rows, per.bln);
  const totA = itemsS.reduce((a, b) => a + Number(b.jumlah), 0);
  const totP = itemsP.reduce((a, b) => a + Number(b.realisasi), 0);
  const totS = itemsS.reduce((a, b) => a + Number(b.realisasi), 0);
  const totTerima = terima.reduce((a, b) => a + Number(b.diterima), 0);
  const paguReg = Number(terima.find((x) => x.kode === "BOSP_REG")?.pagu || 0);
  const ttd = [{ atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }];
  const P = [["tahap1", "Tahap I"], ["tahap2", "Tahap II"], ["tahunan", "Tahunan"]];

  return (
    <>
      <PrintBar title="Laporan Realisasi">
        {P.map(([k, l]) => <Link key={k} href={`?p=${k}`} className={`btn-sm ${(sp?.p || "tahunan") === k ? "btn-primary" : "btn-outline"}`}>{l}</Link>)}
        {BULAN.map((b, i) => <Link key={b} href={`?p=b${i + 1}`} className={`btn-sm ${sp?.p === `b${i + 1}` ? "btn-primary" : "btn-outline"}`}>{b.slice(0, 3)}</Link>)}
      </PrintBar>

      <div className="sheet landscape" style={{ fontSize: 11 }}>
        <Kop s={s} judul="LAPORAN REALISASI PENGGUNAAN DANA BOSP" sub={`Periode ${per.label}`} />
        <Identitas s={s} t={t} />
        <b>I. PENERIMAAN DANA</b>
        <table className="lap" style={{ margin: "4px 0 10px" }}>
          <thead><tr><th>No</th><th>Sumber Dana</th><th>Pagu</th><th>Diterima s.d. Periode</th><th>Belum Diterima</th></tr></thead>
          <tbody>
            {terima.map((x, i) => <tr key={x.id}><td className="c">{i + 1}</td><td>{x.nama}</td><td className="r">{angka(x.pagu)}</td><td className="r">{angka(x.diterima)}</td><td className="r">{angka(Number(x.pagu) - Number(x.diterima))}</td></tr>)}
            <tr><td colSpan={2} className="r"><b>Jumlah</b></td><td className="r"><b>{angka(terima.reduce((a, b) => a + Number(b.pagu), 0))}</b></td><td className="r"><b>{angka(totTerima)}</b></td><td /></tr>
          </tbody>
        </table>
        <b>II. REALISASI BELANJA PER KOMPONEN (Pasal 42 Permendikdasmen No. 8 Tahun 2026)</b>
        <table className="lap" style={{ marginTop: 4 }}>
          <thead><tr><th>No</th><th>Komponen Penggunaan Dana</th><th>Anggaran (RKAS)</th><th>Realisasi Periode Ini</th><th>Realisasi s.d. Periode</th><th>Sisa Anggaran</th><th>%</th><th>% thd BOS Reguler</th></tr></thead>
          <tbody>
            {KOMPONEN.filter((k) => ks[k.kode]).map((k, i) => (
              <tr key={k.kode}><td className="c">{i + 1}</td><td>{k.kode}. {k.nama}</td><td className="r">{angka(ks[k.kode].anggaran)}</td><td className="r">{angka(kp[k.kode]?.realisasi)}</td><td className="r">{angka(ks[k.kode].realisasi)}</td>
                <td className="r">{angka(ks[k.kode].anggaran - ks[k.kode].realisasi)}</td><td className="c">{ks[k.kode].anggaran ? ((ks[k.kode].realisasi / ks[k.kode].anggaran) * 100).toFixed(1) : 0}</td>
                <td className="c">{paguReg ? ((ks[k.kode].realisasi / paguReg) * 100).toFixed(1) : "-"}</td></tr>
            ))}
            <tr><td colSpan={2} className="r"><b>Jumlah</b></td><td className="r"><b>{angka(totA)}</b></td><td className="r"><b>{angka(totP)}</b></td><td className="r"><b>{angka(totS)}</b></td><td className="r"><b>{angka(totA - totS)}</b></td><td className="c"><b>{totA ? ((totS / totA) * 100).toFixed(1) : 0}</b></td><td /></tr>
          </tbody>
        </table>
        <div style={{ marginTop: 10 }}>
          <b>III. SISA DANA per {tgl(per.sampai)}</b>
          <table style={{ marginTop: 4, lineHeight: 1.6 }}><tbody>
            <tr><td style={{ width: 300 }}>Saldo di rekening bank (menurut BKU)</td><td>: {rp(sal.bank)}</td></tr>
            <tr><td>Saldo kas tunai</td><td>: {rp(sal.tunai)}</td></tr>
            <tr><td>Pajak dipungut yang belum disetor (termasuk dalam saldo)</td><td>: {rp(pajakBelum[0].n)}</td></tr>
            <tr><td><b>Sisa dana BOSP</b></td><td>: <b>{rp(sal.total - Number(pajakBelum[0].n))}</b> (<i>{terbilang(sal.total - Number(pajakBelum[0].n))}</i>)</td></tr>
          </tbody></table>
        </div>
        <Ttd kota={s.kota_ttd} tanggal={per.sampai} items={ttd} />
      </div>

      <div className="sheet landscape" style={{ fontSize: 11 }}>
        <Kop s={s} judul="RINCIAN REALISASI PER KEGIATAN DAN REKENING BELANJA" sub={`Periode ${per.label}`} />
        <table className="lap">
          <thead><tr><th>Komp.</th><th>Kode Kegiatan</th><th>Kode Rekening</th><th>Uraian</th><th>Anggaran</th><th>Realisasi Periode</th><th>Realisasi s.d. Periode</th><th>Sisa</th></tr></thead>
          <tbody>
            {itemsS.map((it) => {
              const p = itemsP.find((x) => x.id === it.id);
              return <tr key={it.id}><td className="c">{it.komponen}</td><td>{it.kegiatan_kode}</td><td>{it.rekening_kode}</td><td>{it.uraian}</td><td className="r">{angka(it.jumlah)}</td><td className="r">{angka(p?.realisasi)}</td><td className="r">{angka(it.realisasi)}</td><td className="r">{angka(Number(it.jumlah) - Number(it.realisasi))}</td></tr>;
            })}
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={per.sampai} items={ttd} />
      </div>

      <div className="sheet landscape" style={{ fontSize: 11 }}>
        <Kop s={s} judul="LAPORAN HASIL PENYELESAIAN PELAKSANAAN PENGADAAN BARANG/JASA" sub={`Periode ${per.label} (Pasal 57 huruf c)`} />
        <table className="lap">
          <thead><tr><th>No</th><th>Tanggal</th><th>No. Bukti</th><th>Nama Pekerjaan / Barang</th><th>Rekening</th><th>Penyedia</th><th>Nilai (Rp)</th><th>Cara Bayar</th></tr></thead>
          <tbody>
            {pengadaan.map((b, i) => <tr key={b.id}><td className="c">{i + 1}</td><td style={{ whiteSpace: "nowrap" }}>{tgl(b.tgl)}</td><td>{b.no_bukti}</td><td>{b.uraian}</td><td>{b.rekening_kode} {b.rekening_nama}</td><td>{b.penerima || "-"}</td><td className="r">{angka(b.nominal)}</td><td className="c">{b.media === "tunai" ? "Tunai" : "Transfer"}</td></tr>)}
            <tr><td colSpan={6} className="r"><b>Jumlah</b></td><td className="r"><b>{angka(pengadaan.reduce((a, b) => a + Number(b.nominal), 0))}</b></td><td /></tr>
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={per.sampai} items={ttd} />
      </div>

      <div className="sheet" style={{ fontSize: 13 }}>
        <Kop s={s} judul="SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK" sub="Penggunaan Dana Bantuan Operasional Satuan Pendidikan (BOSP)" />
        <p>Yang bertanda tangan di bawah ini:</p>
        <table style={{ marginLeft: 20, lineHeight: 1.7 }}><tbody>
          <tr><td style={{ width: 140 }}>Nama</td><td>: {s.kepsek_nama || "........................"}</td></tr>
          <tr><td>NIP/NIY</td><td>: {s.kepsek_nip || "........................"}</td></tr>
          <tr><td>Jabatan</td><td>: Kepala {s.nama}</td></tr>
          <tr><td>NPSN</td><td>: {s.npsn || "........"}</td></tr>
        </tbody></table>
        <p style={{ textAlign: "justify", lineHeight: 1.7 }}>
          Menyatakan dengan sesungguhnya bahwa penggunaan Dana BOSP periode {per.label} sebesar <b>{rp(totP)}</b> (<i>{terbilang(totP)}</i>) telah digunakan sesuai dengan RKAS yang disahkan dan ketentuan Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 8 Tahun 2026, dengan bukti-bukti pengeluaran yang sah, lengkap, dan disimpan di sekolah untuk keperluan pemeriksaan.
        </p>
        <p style={{ textAlign: "justify", lineHeight: 1.7 }}>
          Apabila di kemudian hari terdapat kerugian negara akibat kesalahan dalam penggunaan dana tersebut, saya bersedia bertanggung jawab dan menyetorkan kerugian tersebut ke kas negara/daerah sesuai ketentuan peraturan perundang-undangan.
        </p>
        <p>Demikian surat pernyataan ini dibuat dengan sebenarnya.</p>
        <Ttd kota={s.kota_ttd} tanggal={per.sampai} items={[{ jabatan: "Kepala Sekolah", atas: <span style={{ fontSize: 9, color: "#64748b" }}>materai Rp10.000</span>, nama: s.kepsek_nama, nip: s.kepsek_nip || "" }]} />
      </div>
    </>
  );
}
