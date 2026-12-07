import Link from "next/link";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { Kwitansi, Nota, Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";

const JENIS = [["kwitansi", "Kwitansi"], ["nota", "Nota"], ["bast", "BAST"], ["daftar-hadir", "Daftar Hadir"], ["honor", "Daftar Terima Honor/Upah"], ["notulen", "Undangan & Notulen"]];
const rows = (n) => Array.from({ length: n }, (_, i) => i);

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const j = sp?.jenis || "kwitansi";
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const ttdKB = [{ atas: "Mengetahui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }];
  return (
    <>
      <PrintBar title="Template Kosong">
        {JENIS.map(([k, l]) => <Link key={k} href={`?jenis=${k}`} className={`btn-sm ${j === k ? "btn-primary" : "btn-outline"}`}>{l}</Link>)}
      </PrintBar>

      {j === "kwitansi" && <><Kwitansi s={s} b={{}} blank /><Kwitansi s={s} b={{}} blank /></>}
      {j === "nota" && <><Nota s={s} b={{}} rincian={[]} blank /><Nota s={s} b={{}} rincian={[]} blank /></>}

      {j === "bast" && (
        <div className="sheet">
          <Kop s={s} judul="BERITA ACARA SERAH TERIMA BARANG" sub="Nomor: ......../BAST/BOS/........" />
          <p style={{ lineHeight: 1.7 }}>Pada hari ini ............. tanggal ......... bulan ................ tahun ............, yang bertanda tangan di bawah ini:</p>
          <table style={{ marginLeft: 20, lineHeight: 1.7 }}><tbody>
            <tr><td>1.</td><td style={{ width: 90 }}>Nama</td><td>: {s.kepsek_nama || "........................"} — Kepala Sekolah, selanjutnya disebut <b>PIHAK PERTAMA</b></td></tr>
            <tr><td>2.</td><td>Nama</td><td>: {s.pengurus_barang_nama || "........................"} — Pengurus Barang, selanjutnya disebut <b>PIHAK KEDUA</b></td></tr>
          </tbody></table>
          <p>PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA barang hasil pengadaan Dana BOSP/BPOPP sebagai berikut:</p>
          <table className="lap">
            <thead><tr><th>No</th><th>Nama Barang</th><th>Merk/Spesifikasi</th><th>Jumlah</th><th>Satuan</th><th>Harga Satuan</th><th>Nilai Perolehan</th><th>Kode Label</th></tr></thead>
            <tbody>{rows(10).map((i) => <tr key={i} style={{ height: 22 }}><td className="c">{i + 1}</td><td /><td /><td /><td /><td /><td /><td /></tr>)}
              <tr><td colSpan={6} className="r"><b>Jumlah</b></td><td /><td /></tr></tbody>
          </table>
          <p>Terbilang: ..................................................................................................</p>
          <p style={{ textAlign: "justify", lineHeight: 1.6 }}>Barang telah diterima dalam keadaan baik dan lengkap untuk dicatat dalam Buku Inventaris, diberi label kode aset, dan didokumentasikan (foto barang fisik).</p>
          <Ttd kota={false} items={[{ atas: "PIHAK KEDUA", jabatan: "Pengurus Barang", nama: s.pengurus_barang_nama, nip: s.pengurus_barang_nip || "" }, { atas: "PIHAK PERTAMA", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }]} />
        </div>
      )}

      {j === "daftar-hadir" && (
        <div className="sheet">
          <Kop s={s} judul="DAFTAR HADIR KEGIATAN" />
          <table style={{ lineHeight: 1.8 }}><tbody>
            {["Nama Kegiatan", "Hari / Tanggal", "Waktu", "Tempat", "Kode Kegiatan RKAS"].map((x) => <tr key={x}><td style={{ width: 160 }}>{x}</td><td>: ..............................................................................</td></tr>)}
          </tbody></table>
          <table className="lap" style={{ marginTop: 8 }}>
            <thead><tr><th style={{ width: 30 }}>No</th><th>Nama</th><th>Jabatan / Unsur</th><th style={{ width: 160 }}>Tanda Tangan</th></tr></thead>
            <tbody>{rows(25).map((i) => <tr key={i} style={{ height: 24 }}><td className="c">{i + 1}</td><td /><td /><td style={{ textAlign: i % 2 ? "right" : "left" }}>{i + 1}. ..........</td></tr>)}</tbody>
          </table>
          <p style={{ fontSize: 10 }}>Jumlah peserta hadir harus sesuai dengan jumlah konsumsi yang dibelanjakan.</p>
          <Ttd kota={s.kota_ttd} items={[{ atas: "Mengetahui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Ketua Panitia / Penanggung Jawab", nama: "" }]} />
        </div>
      )}

      {j === "honor" && (
        <div className="sheet landscape">
          <Kop s={s} judul="DAFTAR PENERIMAAN HONOR / UPAH" sub={`Bulan .................... Tahun ${t.tahun}`} />
          <table style={{ lineHeight: 1.8 }}><tbody>
            <tr><td style={{ width: 160 }}>Kegiatan</td><td>: ..................................................................</td></tr>
            <tr><td>Dasar (SK Kepala Sekolah)</td><td>: Nomor ................................ tanggal ......................</td></tr>
          </tbody></table>
          <table className="lap" style={{ marginTop: 6 }}>
            <thead><tr><th>No</th><th>Nama</th><th>NIK / NPWP</th><th>NUPTK</th><th>Jabatan/Tugas</th><th>Volume</th><th>Tarif</th><th>Bruto</th><th>PPh 21</th><th>Diterima</th><th>No. Rekening</th><th>Tanda Tangan</th></tr></thead>
            <tbody>{rows(15).map((i) => <tr key={i} style={{ height: 24 }}><td className="c">{i + 1}</td>{rows(10).map((k) => <td key={k} />)}<td style={{ textAlign: i % 2 ? "right" : "left" }}>{i + 1}. ......</td></tr>)}
              <tr><td colSpan={7} className="r"><b>Jumlah</b></td><td /><td /><td /><td colSpan={2} /></tr></tbody>
          </table>
          <p style={{ fontSize: 10 }}>Lampirkan: SK penugasan, fotokopi KTP/NPWP (+ asli untuk verifikasi), bukti transfer ke rekening masing-masing penerima, bukti setor PPh 21. Honor guru non-ASN wajib tercatat di Dapodik, memiliki NUPTK, dan belum menerima TPG (Pasal 43).</p>
          <Ttd kota={s.kota_ttd} items={ttdKB} />
        </div>
      )}

      {j === "notulen" && (
        <>
          <div className="sheet">
            <Kop s={s} />
            <table style={{ lineHeight: 1.7 }}><tbody>
              <tr><td style={{ width: 90 }}>Nomor</td><td>: ............................</td></tr><tr><td>Lampiran</td><td>: -</td></tr><tr><td>Perihal</td><td>: <b>Undangan</b></td></tr>
            </tbody></table>
            <p style={{ marginTop: 12 }}>Kepada Yth.<br />Bapak/Ibu ......................................<br />di Tempat</p>
            <p style={{ marginTop: 12, lineHeight: 1.7, textAlign: "justify" }}>Dengan hormat, mengharap kehadiran Bapak/Ibu pada kegiatan yang akan dilaksanakan pada:</p>
            <table style={{ marginLeft: 20, lineHeight: 1.9 }}><tbody>{["Hari / Tanggal", "Waktu", "Tempat", "Acara"].map((x) => <tr key={x}><td style={{ width: 130 }}>{x}</td><td>: ..................................................</td></tr>)}</tbody></table>
            <p style={{ marginTop: 12 }}>Demikian undangan ini, atas perhatian dan kehadirannya kami sampaikan terima kasih.</p>
            <Ttd kota={s.kota_ttd} items={[{ jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }]} />
          </div>
          <div className="sheet">
            <Kop s={s} judul="NOTULEN RAPAT / KEGIATAN" />
            <table style={{ lineHeight: 1.9 }}><tbody>{["Hari / Tanggal", "Waktu", "Tempat", "Pimpinan Rapat", "Notulis", "Peserta", "Agenda"].map((x) => <tr key={x}><td style={{ width: 140 }}>{x}</td><td>: ........................................................................................</td></tr>)}</tbody></table>
            <p style={{ marginTop: 10 }}><b>Hasil pembahasan / keputusan:</b></p>
            {rows(16).map((i) => <div key={i} style={{ borderBottom: "1px dotted #000", height: 24 }} />)}
            <Ttd kota={s.kota_ttd} items={[{ atas: "Mengetahui,", jabatan: "Pimpinan Rapat", nama: s.kepsek_nama }, { jabatan: "Notulis", nama: "" }]} />
          </div>
        </>
      )}
    </>
  );
}
