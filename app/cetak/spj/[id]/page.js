import { notFound } from "next/navigation";
import { getSekolah } from "@/lib/tahun";
import { getBkuFull } from "@/lib/cetak-data";
import { spjStatus } from "@/lib/spj";
import { Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { rp, tgl } from "@/lib/format";

export default async function Page({ params }) {
  const { id } = await params;
  const [s, b] = await Promise.all([getSekolah(), getBkuFull(id)]);
  if (!b) notFound();
  const st = spjStatus(b);
  return (
    <>
      <PrintBar title="Lembar Kendali SPJ" />
      <div className="sheet">
        <Kop s={s} judul="LEMBAR KENDALI KELENGKAPAN SPJ" sub={`${b.no_bukti} · No. BKU ${b.no_urut} · ${tgl(b.tgl)}`} />
        <p><b>Uraian:</b> {b.uraian} · <b>Nominal:</b> {rp(b.nominal)} · <b>Rekening:</b> {b.rekening_kode} {b.rekening_nama}</p>
        <table className="lap" style={{ marginTop: 8 }}>
          <thead><tr><th style={{ width: 30 }}>No</th><th>Dokumen yang wajib dilampirkan</th><th style={{ width: 70 }}>Ada</th><th style={{ width: 70 }}>Tidak</th><th style={{ width: 140 }}>Keterangan</th></tr></thead>
          <tbody>{st.wajib.map((d, i) => (
            <tr key={d.key}><td className="c">{i + 1}</td><td>{d.label}</td><td className="c">{b.spj?.[d.key] ? "✔" : ""}</td><td className="c">{b.spj?.[d.key] ? "" : "✘"}</td><td /></tr>
          ))}</tbody>
        </table>
        <p style={{ marginTop: 6 }}>Kelengkapan: <b>{st.lengkap}/{st.total} ({st.persen}%)</b> · Verifikasi Kepala Sekolah: <b>{st.verifikasi ? "Sudah" : "Belum"}</b></p>
        <Ttd kota={s.kota_ttd} items={[
          { atas: "Diverifikasi,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
          { atas: "", jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" },
        ]} />
      </div>
    </>
  );
}
