import { notFound } from "next/navigation";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { getBkuFull } from "@/lib/cetak-data";
import { Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { JENIS_BKU } from "@/lib/constants";
import { rp, terbilang, tgl } from "@/lib/format";

export default async function Page({ params }) {
  const { id } = await params;
  const [s, t, b] = await Promise.all([getSekolah(), getTahunAktif(), getBkuFull(id)]);
  if (!b) notFound();
  const pajak = ["ppn", "pph21", "pph22", "pph23", "pph4"].filter((k) => Number(b[k]) > 0);
  const totPajak = pajak.reduce((a, k) => a + Number(b[k]), 0);
  const judul = b.jenis === "pengeluaran" ? "BUKTI PENGELUARAN KAS" : `BUKTI ${JENIS_BKU[b.jenis]?.label.toUpperCase()}`;
  const R = ([a, v]) => <tr key={a}><td style={{ width: 170, padding: "3px 0" }}>{a}</td><td>: {v}</td></tr>;
  return (
    <>
      <PrintBar title={judul} />
      <div className="sheet">
        <Kop s={s} judul={judul} sub={`Nomor: ${b.no_bukti} · No. BKU ${b.no_urut} · TA ${t.tahun}`} />
        <table style={{ width: "100%", fontSize: 13 }}><tbody>
          {[
            ["Tanggal", tgl(b.tgl)], ["Jenis transaksi", JENIS_BKU[b.jenis]?.label], ["Media", b.media === "tunai" ? "Tunai" : "Non-tunai (Bank)"],
            ["Sumber dana", b.sumber_nama || "-"], ["Kode kegiatan", [b.kegiatan_kode, b.kegiatan_uraian].filter(Boolean).join(" ") || "-"],
            ["Kode rekening", [b.rekening_kode, b.rekening_nama].filter(Boolean).join(" ") || "-"], ["Uraian", b.uraian],
            ["Dibayarkan kepada", b.penerima || "-"], ["Rekening penerima", b.penerima_rekening || "-"],
            ["Jumlah bruto", <b key="n">{rp(b.nominal)}</b>], ["Terbilang", <i key="t">{terbilang(b.nominal)}</i>],
          ].map(R)}
        </tbody></table>
        {pajak.length > 0 && (
          <table className="lap" style={{ marginTop: 10, width: "60%" }}>
            <thead><tr><th>Potongan Pajak</th><th>Jumlah</th></tr></thead>
            <tbody>
              {pajak.map((k) => <tr key={k}><td>{k.toUpperCase().replace("PPH", "PPh ")}</td><td className="r">{rp(b[k], false)}</td></tr>)}
              <tr><td><b>Jumlah pajak</b></td><td className="r"><b>{rp(totPajak, false)}</b></td></tr>
              <tr><td><b>Dibayar bersih</b></td><td className="r"><b>{rp(Number(b.nominal) - totPajak, false)}</b></td></tr>
            </tbody>
          </table>
        )}
        <Ttd kota={s.kota_ttd} tanggal={b.tgl} items={[
          { atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
          { atas: "", jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" },
          { atas: "", jabatan: "Penerima", nama: b.penerima },
        ]} />
      </div>
    </>
  );
}
