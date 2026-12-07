import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { daftarSpj } from "@/lib/spj";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { angka, tgl } from "@/lib/format";

export default async function Page() {
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const list = await daftarSpj(t.id);
  return (
    <>
      <PrintBar title="Rekap Kelengkapan SPJ" />
      <div className="sheet landscape" style={{ fontSize: 10.5 }}>
        <Kop s={s} judul="REKAPITULASI KELENGKAPAN SPJ FISIK" sub={`Tahun Anggaran ${t.tahun}`} />
        <Identitas s={s} t={t} />
        <table className="lap">
          <thead><tr><th>No BKU</th><th>Tanggal</th><th>No. Bukti</th><th>Uraian</th><th>Nominal</th><th>Lengkap</th><th>Verifikasi</th><th>Dokumen Kurang</th></tr></thead>
          <tbody>{list.map((r) => (
            <tr key={r.id}><td className="c">{r.no_urut}</td><td style={{ whiteSpace: "nowrap" }}>{tgl(r.tgl)}</td><td>{r.no_bukti}</td><td>{r.uraian}</td><td className="r">{angka(r.nominal)}</td>
              <td className="c">{r.st.lengkap}/{r.st.total}</td><td className="c">{r.st.verifikasi ? "✔" : "-"}</td>
              <td>{r.st.wajib.filter((d) => !r.spj?.[d.key]).map((d) => d.label.split(/[:(]/)[0]).join("; ")}</td></tr>
          ))}</tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={new Date()} items={[{ atas: "Mengetahui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }]} />
      </div>
    </>
  );
}
