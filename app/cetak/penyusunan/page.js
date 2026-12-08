import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { TAHAP_PENYUSUNAN } from "@/lib/aturan";
import { tgl } from "@/lib/format";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const UNSUR = ["Kepala Sekolah", "Bendahara BOSP", "Anggota Tim BOSP (Guru)", "Anggota Tim BOSP (Komite)", "Anggota Tim BOSP (Orang Tua/Wali)", "Ketua Komite Sekolah"];

export default async function Page() {
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const py = t.penyusunan || {};
  const d = py.tanggal_rapat ? new Date(py.tanggal_rapat + "T00:00:00") : null;
  const waktu = d ? `${HARI[d.getDay()]}, ${tgl(py.tanggal_rapat)}` : "....................................";
  const tempat = py.tempat_rapat || "....................................";
  return (
    <>
      <PrintBar title="Dokumen Rapat Penyusunan RKAS" />
      <div className="sheet" style={{ fontSize: 13 }}>
        <Kop s={s} />
        <table style={{ lineHeight: 1.7 }}><tbody>
          <tr><td style={{ width: 90 }}>Nomor</td><td>: ............................</td></tr><tr><td>Lampiran</td><td>: -</td></tr>
          <tr><td>Perihal</td><td>: <b>Undangan Rapat Penyusunan RKAS BOSP Tahun {t.tahun}</b></td></tr>
        </tbody></table>
        <p style={{ marginTop: 12 }}>Kepada Yth.<br />Komite Sekolah, Tim BOSP Sekolah, dan Bapak/Ibu Warga Sekolah<br />di Tempat</p>
        <p style={{ marginTop: 12, lineHeight: 1.7, textAlign: "justify" }}>Dengan hormat, sehubungan dengan penyusunan Rencana Kegiatan dan Anggaran Sekolah (RKAS) BOSP Tahun Anggaran {t.tahun}, kami mengundang Bapak/Ibu untuk hadir pada:</p>
        <table style={{ marginLeft: 20, lineHeight: 1.9 }}><tbody>
          <tr><td style={{ width: 130 }}>Hari / Tanggal</td><td>: {waktu}</td></tr><tr><td>Waktu</td><td>: ................ WIB s.d. selesai</td></tr>
          <tr><td>Tempat</td><td>: {tempat}</td></tr>
          <tr><td style={{ verticalAlign: "top" }}>Acara</td><td>: Pembahasan RKAS BOSP {t.tahun} berdasarkan hasil tinjauan Rapor Pendidikan, evaluasi penggunaan BOSP tahun berjalan, dan telaah kebutuhan riil sekolah</td></tr>
        </tbody></table>
        <p style={{ marginTop: 12 }}>Demikian undangan ini, atas perhatian dan kehadirannya kami sampaikan terima kasih.</p>
        <Ttd kota={s.kota_ttd} tanggal={null} items={[{ jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }]} />
      </div>

      <div className="sheet" style={{ fontSize: 12 }}>
        <Kop s={s} judul={`DAFTAR HADIR RAPAT PENYUSUNAN RKAS BOSP TAHUN ${t.tahun}`} sub={`${waktu} · ${tempat}`} />
        <table className="lap">
          <thead><tr><th style={{ width: 30 }}>No</th><th>Nama</th><th>Unsur / Jabatan</th><th style={{ width: 170 }}>Tanda Tangan</th></tr></thead>
          <tbody>
            {Array.from({ length: 30 }, (_, i) => (
              <tr key={i} style={{ height: 24 }}>
                <td className="c">{i + 1}</td>
                <td>{i === 0 ? s.kepsek_nama : i === 1 ? s.bendahara_nama : i === 5 ? s.komite_nama : ""}</td>
                <td>{UNSUR[i] || (i < 12 ? "Guru / Tenaga Kependidikan" : "Warga Sekolah")}</td>
                <td style={{ textAlign: i % 2 ? "right" : "left" }}>{i + 1}. ..........</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sheet" style={{ fontSize: 13 }}>
        <Kop s={s} judul={`NOTULEN RAPAT PENYUSUNAN RKAS BOSP TAHUN ${t.tahun}`} />
        <table style={{ lineHeight: 1.8 }}><tbody>
          <tr><td style={{ width: 150 }}>Hari / Tanggal</td><td>: {waktu}</td></tr>
          <tr><td>Tempat</td><td>: {tempat}</td></tr>
          <tr><td>Pimpinan Rapat</td><td>: {s.kepsek_nama || "........................"} (Kepala Sekolah)</td></tr>
          <tr><td style={{ verticalAlign: "top" }}>Peserta</td><td>: {py.peserta || "Kepala Sekolah, Tim BOSP Sekolah, Komite Sekolah, dan warga sekolah (daftar hadir terlampir)"}</td></tr>
        </tbody></table>
        <p style={{ marginTop: 10, fontWeight: "bold" }}>Tahapan yang telah dilaksanakan:</p>
        <ol style={{ marginLeft: 24, listStyle: "decimal", lineHeight: 1.7 }}>
          {TAHAP_PENYUSUNAN.slice(0, 4).map((x) => <li key={x.key}>{x.label} {py[x.key] ? "— sudah dilaksanakan" : "— ............"}</li>)}
        </ol>
        <p style={{ marginTop: 10, fontWeight: "bold" }}>Hasil pembahasan / kesepakatan:</p>
        {py.hasil ? <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, textAlign: "justify" }}>{py.hasil}</p> : Array.from({ length: 12 }, (_, i) => <div key={i} style={{ borderBottom: "1px dotted #000", height: 24 }} />)}
        <p style={{ marginTop: 10, lineHeight: 1.7, textAlign: "justify" }}>Hasil kesepakatan tersebut menjadi dasar dituangkannya kebutuhan pelaksanaan anggaran selama satu tahun pada RKAS BOSP Tahun {t.tahun}. Dokumentasi foto dan notulen ini disimpan sekolah sebagai bukti untuk pemeriksaan/uji fisik.</p>
        <Ttd kota={s.kota_ttd} tanggal={py.tanggal_rapat || null} items={[
          { atas: "Mengetahui,", jabatan: "Ketua Komite Sekolah", nama: s.komite_nama },
          { atas: "", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
          { atas: "", jabatan: "Notulis", nama: "" },
        ]} />
      </div>

      <div className="sheet" style={{ fontSize: 13 }}>
        <Kop s={s} judul="LAMPIRAN DOKUMENTASI FOTO RAPAT PENYUSUNAN RKAS" />
        {[1, 2, 3, 4].map((i) => <div key={i} style={{ border: "1px solid #000", height: 220, marginTop: 10, display: "grid", placeItems: "center", color: "#94a3b8" }}>tempel foto {i}</div>)}
      </div>
    </>
  );
}
