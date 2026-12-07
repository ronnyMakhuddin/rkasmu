import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { getSekolah } from "@/lib/tahun";
import { getBkuFull } from "@/lib/cetak-data";
import { Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { rp, angka, terbilang, tgl } from "@/lib/format";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default async function Page({ params }) {
  const { id } = await params;
  const [s, b] = await Promise.all([getSekolah(), getBkuFull(id)]);
  if (!b) notFound();
  const aset = await q("SELECT *, tanggal_bast::text AS tb FROM aset WHERE bku_id=$1 ORDER BY id", [b.id]);
  const items = aset.length ? aset : b.rincian.map((r) => ({ ...r, nama: r.uraian, jumlah: r.volume, nilai: r.jumlah }));
  const tanggal = aset[0]?.tb || b.tgl;
  const d = new Date(tanggal + "T00:00:00");
  const total = items.reduce((a, x) => a + Number(x.nilai), 0);
  return (
    <>
      <PrintBar title="Berita Acara Serah Terima" />
      <div className="sheet">
        <Kop s={s} judul="BERITA ACARA SERAH TERIMA BARANG" sub={`Nomor: ${aset[0]?.no_bast || "......../BAST/BOS/........"}`} />
        <p style={{ textAlign: "justify", lineHeight: 1.6 }}>
          Pada hari ini <b>{HARI[d.getDay()]}</b> tanggal <b>{tgl(tanggal)}</b>, yang bertanda tangan di bawah ini:
        </p>
        <table style={{ marginLeft: 20, lineHeight: 1.6 }}><tbody>
          <tr><td>1.</td><td style={{ width: 90 }}>Nama</td><td>: <b>{s.kepsek_nama || "........................"}</b></td></tr>
          <tr><td /><td>Jabatan</td><td>: Kepala {s.nama}, selanjutnya disebut <b>PIHAK PERTAMA</b></td></tr>
          <tr><td>2.</td><td>Nama</td><td>: <b>{s.pengurus_barang_nama || "........................"}</b></td></tr>
          <tr><td /><td>Jabatan</td><td>: Pengurus Barang {s.nama}, selanjutnya disebut <b>PIHAK KEDUA</b></td></tr>
        </tbody></table>
        <p style={{ textAlign: "justify", lineHeight: 1.6 }}>
          PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA barang hasil pengadaan Dana {b.sumber_nama || "BOSP"} sesuai bukti {b.no_bukti} tanggal {tgl(b.tgl)} dari {b.penerima || "penyedia"}, dengan rincian:
        </p>
        <table className="lap">
          <thead><tr><th>No</th><th>Nama Barang</th><th>Merk/Spesifikasi</th><th>Jumlah</th><th>Satuan</th><th>Harga Satuan</th><th>Nilai Perolehan</th><th>Kode Label</th></tr></thead>
          <tbody>
            {items.map((x, i) => (
              <tr key={i}><td className="c">{i + 1}</td><td>{x.nama}</td><td>{[x.merk_tipe, x.spesifikasi].filter(Boolean).join(", ")}</td><td className="c">{angka(x.jumlah)}</td><td className="c">{x.satuan}</td><td className="r">{angka(x.harga_satuan)}</td><td className="r">{angka(x.nilai)}</td><td className="c">{x.label_kode || ""}</td></tr>
            ))}
            <tr><td colSpan={6} className="r"><b>Jumlah</b></td><td className="r"><b>{angka(total)}</b></td><td /></tr>
          </tbody>
        </table>
        <p>Terbilang: <i>{terbilang(total)}</i></p>
        <p style={{ textAlign: "justify", lineHeight: 1.6 }}>
          Barang tersebut telah diterima dalam keadaan baik dan lengkap oleh PIHAK KEDUA untuk dicatat dalam Buku Inventaris, diberi label kode aset, didokumentasikan, serta dipelihara dan dimanfaatkan untuk kegiatan pendidikan. Demikian berita acara ini dibuat untuk dipergunakan sebagaimana mestinya.
        </p>
        <Ttd kota={false} items={[
          { atas: "PIHAK KEDUA", jabatan: "Pengurus Barang", nama: s.pengurus_barang_nama, nip: s.pengurus_barang_nip || "" },
          { atas: "PIHAK PERTAMA", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
        ]} />
      </div>
    </>
  );
}
