import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { Kop, Ttd } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { getTahapan } from "@/lib/penyusunan";
import { CAPAIAN, DASAR, JENIS_BERKAS, PRIORITAS, UNSUR, biaya, totalBiaya, urutPrioritas } from "@/lib/tahapan";
import { komponenNama } from "@/lib/constants";
import { angka, tgl } from "@/lib/format";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const RAPAT = ["undangan", "hadir", "notulen", "foto"];
const SEMUA = ["rapor", "evaluasi", "telaah", ...RAPAT, "pindai"];
const tebal = { marginTop: 12, fontWeight: "bold" };
const paragraf = { whiteSpace: "pre-wrap", lineHeight: 1.6, textAlign: "justify" };

/** ?bagian=semua untuk berkas lengkap, nama satu bagian, atau kosong untuk dokumen rapat. */
export default async function Page({ searchParams }) {
  const { bagian } = await searchParams;
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const { py, tahap, berkas, masuk } = await getTahapan(t);
  const isi = bagian === "semua" ? SEMUA : SEMUA.includes(bagian) ? [bagian] : RAPAT;
  const d = py.tanggal_rapat ? new Date(py.tanggal_rapat + "T00:00:00") : null;
  const waktu = d ? `${HARI[d.getDay()]}, ${tgl(py.tanggal_rapat)}` : "....................................";
  const tempat = py.tempat_rapat || "....................................";
  const hadirin = py.hadirin || [];
  const rapor = py.rapor_data || {}, ev = py.evaluasi_data || {}, tl = py.telaah_data || {};
  const evRows = (ev.rows || []).filter((r) => r.anggaran || r.realisasi || r.catatan);
  const jml = (f) => evRows.reduce((a, r) => a + r[f], 0);
  const persen = (a, b) => (a ? `${Math.round((b / a) * 100)}%` : "-");
  const kebutuhan = urutPrioritas(tl.rows || []);
  const fotos = berkas.filter((b) => b.jenis === "foto");
  const pindai = berkas.filter((b) => ["notulen", "daftar_hadir", "gabungan"].includes(b.jenis));
  const ttdTim = (tanggal) => (
    <Ttd kota={s.kota_ttd} tanggal={tanggal || null} items={[
      { atas: "Mengetahui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
      { atas: "", jabatan: "Bendahara BOSP", nama: s.bendahara_nama, nip: s.bendahara_nip || "" },
    ]} />
  );
  const kosong = (n, kolom) => Array.from({ length: n }, (_, i) => <tr key={i} style={{ height: 28 }}>{Array.from({ length: kolom }, (_, j) => <td key={j} />)}</tr>);

  return (
    <>
      <PrintBar title={isi.length > 1 ? "Berkas Penyusunan RKAS" : "Dokumen Penyusunan RKAS"} />
      {isi.includes("rapor") && (
        <div className="sheet" style={{ fontSize: 12 }}>
          <Kop s={s} judul="HASIL TINJAUAN RAPOR PENDIDIKAN" sub={`Dasar penyusunan RKAS BOSP Tahun ${t.tahun}`} />
          <p>Tanggal tinjauan: {rapor.tanggal ? tgl(rapor.tanggal) : "...................."}<br />Rapor Pendidikan tahun: {rapor.tahun_rapor || "............"}</p>
          <table className="lap" style={{ marginTop: 8 }}>
            <thead><tr><th style={{ width: 30 }}>No</th><th>Indikator</th><th style={{ width: 70 }}>Capaian</th><th style={{ width: 50 }}>Skor</th><th>Akar Masalah</th><th>Rencana Benahi</th></tr></thead>
            <tbody>{rapor.rows?.length ? rapor.rows.map((r, i) => <tr key={i}><td className="c">{i + 1}</td><td>{r.kode} {r.indikator}</td><td className="c">{CAPAIAN[r.capaian] || ""}</td><td className="c">{r.skor}</td><td>{r.akar}</td><td style={{ whiteSpace: "pre-wrap" }}>{r.benahi}</td></tr>) : kosong(10, 6)}</tbody>
          </table>
          {rapor.catatan && <><p style={tebal}>Catatan:</p><p style={paragraf}>{rapor.catatan}</p></>}
          {ttdTim(rapor.tanggal)}
        </div>
      )}

      {isi.includes("evaluasi") && (
        <div className="sheet" style={{ fontSize: 12 }}>
          <Kop s={s} judul={`EVALUASI PENGGUNAAN DANA BOSP TAHUN ${ev.tahun || t.tahun - 1}`} sub={`Dasar penyusunan RKAS BOSP Tahun ${t.tahun}`} />
          <p>Tanggal evaluasi: {ev.tanggal ? tgl(ev.tanggal) : "...................."}</p>
          <table className="lap" style={{ marginTop: 8 }}>
            <thead><tr><th>Komponen</th><th style={{ width: 95 }}>Anggaran (Rp)</th><th style={{ width: 95 }}>Realisasi (Rp)</th><th style={{ width: 45 }}>%</th><th style={{ width: 95 }}>Sisa (Rp)</th><th>Kendala / Tindak Lanjut</th></tr></thead>
            <tbody>
              {evRows.length ? evRows.map((r) => <tr key={r.kode}><td>{r.kode}. {komponenNama(r.kode)}</td><td className="r">{angka(r.anggaran)}</td><td className="r">{angka(r.realisasi)}</td><td className="r">{persen(r.anggaran, r.realisasi)}</td><td className="r">{angka(r.anggaran - r.realisasi)}</td><td>{r.catatan}</td></tr>) : kosong(12, 6)}
              {evRows.length > 0 && <tr style={{ fontWeight: "bold" }}><td>Jumlah</td><td className="r">{angka(jml("anggaran"))}</td><td className="r">{angka(jml("realisasi"))}</td><td className="r">{persen(jml("anggaran"), jml("realisasi"))}</td><td className="r">{angka(jml("anggaran") - jml("realisasi"))}</td><td /></tr>}
            </tbody>
          </table>
          <p style={tebal}>Kesimpulan:</p>
          {ev.kesimpulan ? <p style={paragraf}>{ev.kesimpulan}</p> : Array.from({ length: 5 }, (_, i) => <div key={i} style={{ borderBottom: "1px dotted #000", height: 24 }} />)}
          {ttdTim(ev.tanggal)}
        </div>
      )}

      {isi.includes("telaah") && (
        <div className="sheet" style={{ fontSize: 12 }}>
          <Kop s={s} judul="TELAAH KEBUTUHAN RIIL SEKOLAH" sub={`Dasar penyusunan RKAS BOSP Tahun ${t.tahun}`} />
          <p>Tanggal telaah: {tl.tanggal ? tgl(tl.tanggal) : "...................."}</p>
          <table className="lap" style={{ marginTop: 8 }}>
            <thead><tr><th style={{ width: 30 }}>No</th><th>Kebutuhan</th><th>Dasar / Alasan</th><th style={{ width: 60 }}>Prioritas</th><th style={{ width: 75 }}>Volume</th><th style={{ width: 95 }}>Perkiraan Biaya (Rp)</th><th style={{ width: 60 }}>Di RKAS</th></tr></thead>
            <tbody>
              {kebutuhan.length ? kebutuhan.map((r, i) => <tr key={r.id}><td className="c">{i + 1}</td><td>{r.kebutuhan}</td><td>{DASAR[r.dasar]}{r.alasan && <><br />{r.alasan}</>}</td><td className="c">{PRIORITAS[r.prioritas]}</td><td className="c">{r.volume.toLocaleString("id-ID")} {r.satuan}</td><td className="r">{angka(biaya(r))}</td><td className="c">{masuk[r.id] !== undefined ? "Ya" : "Belum"}</td></tr>) : kosong(15, 7)}
              {kebutuhan.length > 0 && <tr style={{ fontWeight: "bold" }}><td colSpan={5}>Jumlah</td><td className="r">{angka(totalBiaya(kebutuhan))}</td><td /></tr>}
            </tbody>
          </table>
          {tl.catatan && <><p style={tebal}>Catatan:</p><p style={paragraf}>{tl.catatan}</p></>}
          {ttdTim(tl.tanggal)}
        </div>
      )}

      {isi.includes("undangan") && (
        <div className="sheet" style={{ fontSize: 13 }}>
          <Kop s={s} />
          <table style={{ lineHeight: 1.7 }}><tbody>
            <tr><td style={{ width: 90 }}>Nomor</td><td>: {py.nomor_undangan || "............................"}</td></tr><tr><td>Lampiran</td><td>: -</td></tr>
            <tr><td>Perihal</td><td>: <b>Undangan Rapat Penyusunan RKAS BOSP Tahun {t.tahun}</b></td></tr>
          </tbody></table>
          <p style={{ marginTop: 12 }}>Kepada Yth.<br />Komite Sekolah, Tim BOSP Sekolah, dan Bapak/Ibu Warga Sekolah<br />di Tempat</p>
          <p style={{ marginTop: 12, lineHeight: 1.7, textAlign: "justify" }}>Dengan hormat, sehubungan dengan penyusunan Rencana Kegiatan dan Anggaran Sekolah (RKAS) BOSP Tahun Anggaran {t.tahun}, kami mengundang Bapak/Ibu untuk hadir pada:</p>
          <table style={{ marginLeft: 20, lineHeight: 1.9 }}><tbody>
            <tr><td style={{ width: 130 }}>Hari / Tanggal</td><td>: {waktu}</td></tr><tr><td>Waktu</td><td>: {py.waktu_rapat || "................"} WIB s.d. selesai</td></tr>
            <tr><td>Tempat</td><td>: {tempat}</td></tr>
            <tr><td style={{ verticalAlign: "top" }}>Acara</td><td>: Pembahasan RKAS BOSP {t.tahun} berdasarkan hasil tinjauan Rapor Pendidikan, evaluasi penggunaan BOSP tahun berjalan, dan telaah kebutuhan riil sekolah</td></tr>
          </tbody></table>
          <p style={{ marginTop: 12 }}>Demikian undangan ini, atas perhatian dan kehadirannya kami sampaikan terima kasih.</p>
          <Ttd kota={s.kota_ttd} tanggal={null} items={[{ jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }]} />
        </div>
      )}

      {isi.includes("hadir") && (
        <div className="sheet" style={{ fontSize: 12 }}>
          <Kop s={s} judul={`DAFTAR HADIR RAPAT PENYUSUNAN RKAS BOSP TAHUN ${t.tahun}`} sub={`${waktu} · ${tempat}`} />
          <table className="lap">
            <thead><tr><th style={{ width: 30 }}>No</th><th>Nama</th><th>Unsur / Jabatan</th><th style={{ width: 170 }}>Tanda Tangan</th></tr></thead>
            <tbody>
              {Array.from({ length: Math.max(30, hadirin.length) }, (_, i) => (
                <tr key={i} style={{ height: 24 }}>
                  <td className="c">{i + 1}</td>
                  <td>{hadirin[i]?.nama}</td>
                  <td>{hadirin[i] && (hadirin[i].jabatan && hadirin[i].jabatan !== UNSUR[hadirin[i].unsur] ? `${UNSUR[hadirin[i].unsur]} (${hadirin[i].jabatan})` : UNSUR[hadirin[i].unsur])}</td>
                  <td style={{ textAlign: i % 2 ? "right" : "left" }}>{i + 1}. ..........</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isi.includes("notulen") && (
        <div className="sheet" style={{ fontSize: 13 }}>
          <Kop s={s} judul={`NOTULEN RAPAT PENYUSUNAN RKAS BOSP TAHUN ${t.tahun}`} />
          <table style={{ lineHeight: 1.8 }}><tbody>
            <tr><td style={{ width: 150 }}>Hari / Tanggal</td><td>: {waktu}</td></tr>
            <tr><td>Tempat</td><td>: {tempat}</td></tr>
            <tr><td>Pimpinan Rapat</td><td>: {s.kepsek_nama || "........................"} (Kepala Sekolah)</td></tr>
            <tr><td style={{ verticalAlign: "top" }}>Peserta</td><td>: {hadirin.length ? `${hadirin.length} orang dari unsur ${Object.keys(UNSUR).filter((u) => hadirin.some((h) => h.unsur === u)).map((u) => UNSUR[u]).join(", ")} (daftar hadir terlampir)` : py.peserta || "Kepala Sekolah, Tim BOSP Sekolah, Komite Sekolah, dan warga sekolah (daftar hadir terlampir)"}</td></tr>
          </tbody></table>
          <p style={{ marginTop: 10, fontWeight: "bold" }}>Tahapan yang telah dilaksanakan:</p>
          <ol style={{ marginLeft: 24, listStyle: "decimal", lineHeight: 1.7 }}>
            {tahap.slice(0, 4).map((x) => <li key={x.key}>{x.label} {x.ok ? "— sudah dilaksanakan" : "— ............"}</li>)}
          </ol>
          {py.pembahasan && <><p style={{ marginTop: 10, fontWeight: "bold" }}>Pokok pembahasan:</p><p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{py.pembahasan}</p></>}
          <p style={{ marginTop: 10, fontWeight: "bold" }}>Hasil pembahasan / kesepakatan:</p>
          {py.hasil ? <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, textAlign: "justify" }}>{py.hasil}</p> : Array.from({ length: 12 }, (_, i) => <div key={i} style={{ borderBottom: "1px dotted #000", height: 24 }} />)}
          <p style={{ marginTop: 10, lineHeight: 1.7, textAlign: "justify" }}>Hasil kesepakatan tersebut menjadi dasar dituangkannya kebutuhan pelaksanaan anggaran selama satu tahun pada RKAS BOSP Tahun {t.tahun}. Dokumentasi foto dan notulen ini disimpan sekolah sebagai bukti untuk pemeriksaan/uji fisik.</p>
          <Ttd kota={s.kota_ttd} tanggal={py.tanggal_rapat || null} items={[
            { atas: "Mengetahui,", jabatan: "Ketua Komite Sekolah", nama: s.komite_nama },
            { atas: "", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" },
            { atas: "", jabatan: "Notulis", nama: py.notulis || "" },
          ]} />
        </div>
      )}

      {isi.includes("foto") && (
        <div className="sheet" style={{ fontSize: 13 }}>
          <Kop s={s} judul="LAMPIRAN DOKUMENTASI FOTO RAPAT PENYUSUNAN RKAS" sub={d ? `${waktu} · ${tempat}` : null} />
          {fotos.length ? fotos.map((f, i) => (
            <figure key={f.id} style={{ marginTop: 14, textAlign: "center", breakInside: "avoid" }}>
              <img src={`/api/penyusunan/${f.id}`} alt={f.keterangan || `Foto ${i + 1}`} style={{ maxWidth: "100%", maxHeight: 380, margin: "0 auto", border: "1px solid #000" }} />
              <figcaption style={{ marginTop: 4 }}>Foto {i + 1}{f.keterangan ? `. ${f.keterangan}` : ""}</figcaption>
            </figure>
          )) : [1, 2, 3, 4].map((i) => <div key={i} style={{ border: "1px solid #000", height: 220, marginTop: 10, display: "grid", placeItems: "center", color: "#94a3b8" }}>tempel foto {i}</div>)}
        </div>
      )}

      {isi.includes("pindai") && pindai.map((b) => (
        <div key={b.id} className="sheet" style={{ fontSize: 13 }}>
          <p style={{ fontWeight: "bold", marginBottom: 8 }}>{JENIS_BERKAS[b.jenis]}</p>
          {b.mime.startsWith("image/") ? <img src={`/api/penyusunan/${b.id}`} alt={b.nama} style={{ maxWidth: "100%", maxHeight: "245mm", margin: "0 auto" }} />
            : <p>Berkas PDF dicetak terpisah: <a href={`/api/penyusunan/${b.id}`} target="_blank" style={{ textDecoration: "underline" }}>{b.nama}</a></p>}
        </div>
      ))}
    </>
  );
}
