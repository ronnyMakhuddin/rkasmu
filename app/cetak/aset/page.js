import { q } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { angka, tgl } from "@/lib/format";

export default async function Page() {
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const list = await q("SELECT *, tanggal_perolehan::text AS tgl FROM aset ORDER BY tanggal_perolehan NULLS LAST, id");
  return (
    <>
      <PrintBar title="Buku Inventaris Aset" />
      <div className="sheet landscape" style={{ fontSize: 10.5 }}>
        <Kop s={s} judul="BUKU INVENTARIS BARANG / ASET SEKOLAH" sub={`Keadaan per ${tgl(new Date())}`} />
        <Identitas s={s} t={t} extra={[["Pengurus Barang", s.pengurus_barang_nama]]} />
        <table className="lap">
          <thead><tr><th>No</th><th>Kode Label</th><th>Kode Rekening</th><th>Nama Barang</th><th>Merk/Tipe</th><th>Spesifikasi</th><th>Jml</th><th>Satuan</th><th>Tgl Perolehan</th><th>No. BAST</th><th>Nilai (Rp)</th><th>Lokasi</th><th>Kondisi</th></tr></thead>
          <tbody>
            {list.map((a, i) => <tr key={a.id}><td className="c">{i + 1}</td><td>{a.label_kode}</td><td>{a.kode_rekening}</td><td>{a.nama}</td><td>{a.merk_tipe}</td><td>{a.spesifikasi}</td><td className="c">{angka(a.jumlah)}</td><td>{a.satuan}</td><td>{tgl(a.tgl)}</td><td>{a.no_bast}</td><td className="r">{angka(a.nilai)}</td><td>{a.lokasi}</td><td>{a.kondisi}</td></tr>)}
            <tr><td colSpan={10} className="r"><b>Jumlah</b></td><td className="r"><b>{angka(list.reduce((a, b) => a + Number(b.nilai), 0))}</b></td><td colSpan={2} /></tr>
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={new Date()} items={[{ atas: "Mengetahui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Pengurus Barang", nama: s.pengurus_barang_nama, nip: s.pengurus_barang_nip || "" }]} />
      </div>
    </>
  );
}
