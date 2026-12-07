import { q } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { KOMPONEN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { angka } from "@/lib/format";

export default async function Page() {
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const [sumber, items] = await Promise.all([
    q("SELECT * FROM sumber_dana WHERE tahun_id=$1 ORDER BY id", [t.id]),
    q(`SELECT r.*, rr.nama AS rekening_nama, sd.nama AS sumber_nama FROM rkas_item r LEFT JOIN ref_rekening rr ON rr.kode=r.rekening_kode LEFT JOIN sumber_dana sd ON sd.id=r.sumber_dana_id
       WHERE r.tahun_id=$1 ORDER BY r.komponen NULLS LAST, r.kegiatan_kode, r.rekening_kode, r.id`, [t.id]),
  ]);
  const totalPagu = sumber.reduce((a, b) => a + Number(b.pagu), 0);
  const total = items.reduce((a, b) => a + Number(b.jumlah), 0);
  const byK = {};
  for (const it of items) ((byK[it.komponen || "-"] ||= {})[`${it.kegiatan_kode}|${it.kegiatan_uraian}`] ||= []).push(it);
  const ttd = [
    { atas: "Mengetahui,", jabatan: "Ketua Komite Sekolah", nama: s.komite_nama },
    { atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
    { atas: "", jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" },
  ];
  let no = 0;
  return (
    <>
      <PrintBar title={`RKAS ${t.tahun}`} />
      <div className="sheet landscape">
        <Kop s={s} judul={`RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS) TAHUN ANGGARAN ${t.tahun}`} sub={`Versi ${t.versi} · Status: ${t.status_rkas.toUpperCase()}`} />
        <Identitas s={s} t={t} />
        <b>A. PENERIMAAN</b>
        <table className="lap" style={{ margin: "4px 0 10px" }}>
          <thead><tr><th>No</th><th>Sumber Dana</th><th>Tahap I</th><th>Tahap II</th><th>Jumlah (Rp)</th></tr></thead>
          <tbody>
            {sumber.map((x, i) => <tr key={x.id}><td className="c">{i + 1}</td><td>{x.nama}</td><td className="r">{angka(x.pagu_tahap1)}</td><td className="r">{angka(x.pagu_tahap2)}</td><td className="r">{angka(x.pagu)}</td></tr>)}
            <tr><td colSpan={4} className="r"><b>Total Penerimaan</b></td><td className="r"><b>{angka(totalPagu)}</b></td></tr>
          </tbody>
        </table>
        <b>B. BELANJA</b>
        <table className="lap" style={{ marginTop: 4 }}>
          <thead><tr><th>No</th><th>Kode Rekening</th><th>Uraian</th><th>Volume</th><th>Satuan</th><th>Harga Satuan</th><th>Jumlah (Rp)</th><th>Tahap</th><th>Sumber</th></tr></thead>
          <tbody>
            {KOMPONEN.filter((k) => byK[k.kode]).concat(byK["-"] ? [{ kode: "-", nama: "Lainnya" }] : []).map((k) => {
              const keg = byK[k.kode];
              const subtotal = Object.values(keg).flat().reduce((a, b) => a + Number(b.jumlah), 0);
              return [
                <tr key={k.kode}><td colSpan={6} style={{ background: "#e2e8f0" }}><b>{k.kode}. {k.nama}</b></td><td className="r" style={{ background: "#e2e8f0" }}><b>{angka(subtotal)}</b></td><td colSpan={2} style={{ background: "#e2e8f0" }} /></tr>,
                ...Object.entries(keg).flatMap(([g, its]) => {
                  const [kode, ur] = g.split("|");
                  return [
                    <tr key={g}><td /><td>{kode}</td><td colSpan={4}><i>{ur}</i></td><td className="r"><i>{angka(its.reduce((a, b) => a + Number(b.jumlah), 0))}</i></td><td colSpan={2} /></tr>,
                    ...its.map((it) => (
                      <tr key={it.id}><td className="c">{++no}</td><td>{it.rekening_kode}</td><td>{it.uraian}{it.spesifikasi ? ` (${it.spesifikasi})` : ""}</td><td className="c">{angka(it.volume)}</td><td className="c">{it.satuan}</td><td className="r">{angka(it.harga_satuan)}</td><td className="r">{angka(it.jumlah)}</td><td className="c">{it.tahap}</td><td>{it.sumber_nama}</td></tr>
                    )),
                  ];
                }),
              ];
            })}
            <tr><td colSpan={6} className="r"><b>Total Belanja</b></td><td className="r"><b>{angka(total)}</b></td><td colSpan={2} /></tr>
            <tr><td colSpan={6} className="r"><b>Selisih Penerimaan − Belanja</b></td><td className="r"><b>{angka(totalPagu - total)}</b></td><td colSpan={2} /></tr>
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={t.tanggal_pengesahan} items={ttd} />
      </div>
    </>
  );
}
