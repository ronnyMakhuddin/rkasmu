import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { denganTren, getRencana } from "@/lib/rencana-data";
import { kondisi, tahunRkjm } from "@/lib/rencana";
import { CAPAIAN } from "@/lib/tahapan";
import { BULAN } from "@/lib/constants";
import { angka } from "@/lib/format";
import { logoUrl } from "@/lib/logo";
import { Kop, Ttd } from "@/components/cetak";
import LembarRkas from "@/components/LembarRkas";
import PrintBar from "@/components/PrintBar";

const JUDUL = { semua: "DOKUMEN PERENCANAAN BERBASIS DATA", rkjm: "RENCANA KERJA JANGKA MENENGAH (RKJM)", rkt: "RENCANA KERJA TAHUNAN (RKT)" };
const bab = { margin: "12px 0 4px", fontWeight: "bold" };
const wadah = { whiteSpace: "pre-wrap", lineHeight: 1.6, textAlign: "justify" };

const Baris = ({ teks }) => {
  const isi = (teks || "").split("\n").map((x) => x.replace(/^\s*(\d+[.)]|[-•])\s*/, "").trim()).filter(Boolean);
  if (!isi.length) return Array.from({ length: 3 }, (_, i) => <div key={i} style={{ borderBottom: "1px dotted #000", height: 22 }} />);
  return <ol style={{ marginLeft: 22, listStyle: "decimal", lineHeight: 1.6 }}>{isi.map((x, i) => <li key={i}>{x}</li>)}</ol>;
};

/** ?bagian=rkjm atau rkt untuk satu dokumen; tanpa bagian berarti dokumen lengkap sampai RKAS. */
export default async function Page({ searchParams }) {
  const { bagian: b } = await searchParams;
  const bagian = b === "rkjm" || b === "rkt" ? b : "semua";
  const ada = (x) => bagian === "semua" || bagian === x;
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const { rkjm, rkt, kelompok } = await getRencana(t);
  const rapor = await denganTren(t.penyusunan?.rapor_data || {});
  const th = tahunRkjm(rkjm?.tahun_awal || t.tahun);
  const periode = `${th[0]}–${th[3]}`;
  const tahunRapor = rkjm?.tahun_rapor || rapor.tahun_rapor;
  const sub = bagian === "rkjm" ? `PERIODE ${periode}` : bagian === "rkt" ? `TAHUN ${t.tahun}` : `RKJM ${periode} • RKT ${t.tahun} • RKAS ${t.tahun}`;
  const kepsek = { atas: "Ditetapkan oleh,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" };
  const komite = { atas: "Menyetujui,", jabatan: "Ketua Komite Sekolah", nama: s.komite_nama };
  const waktu = (k) => [...new Set([k.mulai, k.selesai].filter(Boolean))].map((x) => BULAN[x - 1]).join(" s.d. ");
  const berisi = kelompok.filter((p) => p.kegiatan.length);
  const total = (f) => berisi.flatMap((p) => p.kegiatan).reduce((a, k) => a + k[f], 0);

  return (
    <div className="dokumen">
      <PrintBar title={bagian === "semua" ? "Dokumen Perencanaan" : bagian.toUpperCase()} />

      <div className="sheet cover">
        <div>
          <div>
            <div style={{ fontSize: 25, fontWeight: "bold", lineHeight: 1.35 }}>{bagian === "semua" ? <>DOKUMEN<br />PERENCANAAN BERBASIS DATA</> : JUDUL[bagian]}</div>
            <div style={{ fontSize: 15, fontWeight: "bold", marginTop: 34, lineHeight: 1.6 }}>{sub}{tahunRapor && <><br />RAPOR PENDIDIKAN TAHUN {tahunRapor}</>}</div>
          </div>
          <img src={logoUrl(s)} alt="Logo sekolah" style={{ width: 190, height: 190, objectFit: "contain" }} />
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>
            {s.yayasan && <div style={{ fontWeight: "bold" }}>{s.yayasan.toUpperCase()}</div>}
            <div style={{ fontSize: 21, fontWeight: "bold" }}>{(s.nama || "").toUpperCase()}</div>
            {s.npsn && <div>NPSN {s.npsn}</div>}
            <div style={{ marginTop: 12 }}>{[s.alamat, s.desa, s.kecamatan && `Kec. ${s.kecamatan}`, s.kabupaten, s.provinsi].filter(Boolean).join(", ")}</div>
            <div style={{ fontSize: 17, fontWeight: "bold", marginTop: 26 }}>TAHUN {bagian === "rkjm" ? periode : t.tahun}</div>
          </div>
        </div>
      </div>

      {bagian === "semua" && (
        <div className="sheet" style={{ fontSize: 13 }}>
          <Kop s={s} judul="LEMBAR PENGESAHAN" />
          <p style={{ ...wadah, marginTop: 20 }}>Dokumen perencanaan {s.nama} yang memuat Rencana Kerja Jangka Menengah (RKJM) periode {periode}, Rencana Kerja Tahunan (RKT) tahun {t.tahun}, dan Rencana Kegiatan dan Anggaran Sekolah (RKAS) tahun {t.tahun} ini disetujui dan disahkan untuk dilaksanakan.</p>
          <Ttd kota={s.kota_ttd} tanggal={null} items={[komite, { ...kepsek, atas: "Mengesahkan," }]} />
        </div>
      )}

      {bagian === "semua" && rapor.rows?.length > 0 && (
        <div className="sheet" style={{ fontSize: 12 }}>
          <Kop s={s} judul={`CAPAIAN RAPOR PENDIDIKAN TAHUN ${rapor.tahun_rapor || ""}`} sub="Dasar penyusunan RKJM dan RKT" />
          <table className="lap" style={{ marginTop: 8 }}>
            <thead><tr><th style={{ width: 30 }}>No</th><th>Indikator</th><th style={{ width: 90 }}>Capaian</th>{rapor.tahun_tren.map((x) => <th key={x} style={{ width: 54 }}>Skor {x}</th>)}</tr></thead>
            <tbody>{rapor.rows.map((r, i) => <tr key={i}><td className="c">{i + 1}</td><td>{r.kode} {r.indikator}</td><td className="c">{CAPAIAN[r.capaian]}</td>{rapor.tahun_tren.map((x) => <td key={x} className="c">{r.tren.find((v) => v.tahun === x)?.skor || "-"}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}

      {ada("rkjm") && (
        <div className="sheet landscape" style={{ fontSize: 12 }}>
          <Kop s={s} judul="RENCANA KERJA JANGKA MENENGAH (RKJM)" sub={`Periode ${periode}`} />
          <p style={bab}>A. Visi</p>{rkjm?.visi ? <p style={wadah}>{rkjm.visi}</p> : <Baris />}
          <p style={bab}>B. Misi</p><Baris teks={rkjm?.misi} />
          <p style={bab}>C. Tujuan Sekolah</p><Baris teks={rkjm?.tujuan} />
          <p style={bab}>D. Program dan Target</p>
          <table className="lap">
            <thead><tr><th style={{ width: 28 }}>No</th><th>Indikator</th><th>Program</th><th style={{ width: 80 }}>Kondisi Awal</th>{th.map((x) => <th key={x} style={{ width: 58 }}>{x}</th>)}<th style={{ width: 110 }}>Penanggung Jawab</th></tr></thead>
            <tbody>{(rkjm?.program || []).map((p, i) => <tr key={p.id} style={{ breakInside: "avoid" }}><td className="c">{i + 1}</td><td>{p.kode} {p.indikator}</td><td>{p.program}</td><td className="c">{p.awal}{p.capaian && <><br />({CAPAIAN[p.capaian]})</>}</td>{p.target.map((x, j) => <td key={j} className="c">{x}</td>)}<td>{p.pj}</td></tr>)}</tbody>
          </table>
          <Ttd kota={s.kota_ttd} tanggal={rkjm?.tanggal} items={[komite, kepsek]} />
        </div>
      )}

      {ada("rkt") && (
        <div className="sheet landscape" style={{ fontSize: 11 }}>
          <Kop s={s} judul="RENCANA KERJA TAHUNAN (RKT)" sub={`Tahun ${t.tahun}`} />
          <table className="lap" style={{ marginTop: 8 }}>
            <thead><tr><th style={{ width: 24 }}>No</th><th>Identifikasi</th><th>Akar Masalah</th><th>Kegiatan Benahi</th><th>Penjelasan Implementasi</th><th style={{ width: 70 }}>Waktu</th><th style={{ width: 80 }}>Penanggung Jawab</th><th style={{ width: 40 }}>Butuh Biaya</th><th style={{ width: 80 }}>Kebutuhan (Rp)</th><th style={{ width: 80 }}>Di RKAS (Rp)</th></tr></thead>
            {berisi.map((p, i) => (
              <tbody key={p.id}>{p.kegiatan.map((k, j) => (
                <tr key={k.id} style={{ breakInside: "avoid" }}>
                  {j === 0 && <><td className="c" rowSpan={p.kegiatan.length}>{i + 1}</td><td rowSpan={p.kegiatan.length}>{p.kode} {p.indikator}{kondisi(p) && <><br />({kondisi(p)})</>}{p.sasaran && <><br /><b>Target {t.tahun}: {p.sasaran}</b></>}</td></>}
                  <td>{k.akar || p.akar}</td><td>{k.kegiatan}</td><td>{k.penjelasan}</td><td className="c">{waktu(k)}</td><td>{k.pj}</td><td className="c">{k.biaya ? "Ya" : "Tidak"}</td><td className="r">{k.biaya ? angka(k.telaah) : "-"}</td><td className="r">{k.biaya ? angka(k.rkas) : "-"}</td>
                </tr>
              ))}</tbody>
            ))}
            <tbody>{berisi.length ? <tr style={{ fontWeight: "bold" }}><td colSpan={8} className="r">Jumlah</td><td className="r">{angka(total("telaah"))}</td><td className="r">{angka(total("rkas"))}</td></tr> : <tr><td colSpan={10} className="c">Belum ada kegiatan</td></tr>}</tbody>
          </table>
          {rkt.catatan && <><p style={bab}>Catatan:</p><p style={wadah}>{rkt.catatan}</p></>}
          <Ttd kota={s.kota_ttd} tanggal={rkt.tanggal || null} items={[komite, kepsek]} />
        </div>
      )}

      {bagian === "semua" && <LembarRkas s={s} t={t} />}
    </div>
  );
}
