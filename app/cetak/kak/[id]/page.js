import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { Kop } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { KELOMPOK_KAK, REK_BAHAN_BANGUNAN, REK_UPAH_TUKANG } from "@/lib/aturan";
import { angka, rp, terbilang, tgl } from "@/lib/format";

export default async function Page({ params }) {
  const { id } = await params;
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const k = await one(`SELECT k.*, k.tanggal::text AS tgl, rk.uraian AS kegiatan_uraian, rk.sub_program, ra.nama AS rekening_alat_nama
    FROM kak_perbaikan k LEFT JOIN ref_kegiatan rk ON rk.kode=k.kegiatan_kode LEFT JOIN ref_rekening ra ON ra.kode=k.rekening_alat WHERE k.id=$1`, [Number(id)]);
  if (!k) notFound();
  const rin = k.rincian || [];
  const sub = (g) => rin.filter((r) => r.kelompok === g).reduce((a, r) => a + Number(r.volume) * Number(r.harga), 0);
  const total = sub("A") + sub("B") + sub("C");
  const judul = (k.judul || "").toUpperCase();
  const nm = (s.nama || "SMK Mamba'ul Ulum").toUpperCase();
  const H = ({ n, children }) => <p style={{ fontWeight: "bold", marginTop: 10 }}>{n}. {children}</p>;
  const P = { textAlign: "justify", lineHeight: 1.6, marginLeft: 18 };
  return (
    <>
      <PrintBar title={`KAK ${k.judul}`} />
      <div className="sheet" style={{ fontSize: 12.5 }}>
        <Kop s={s} />
        <div style={{ textAlign: "center", fontWeight: "bold", fontSize: 14, lineHeight: 1.5 }}>
          KERANGKA ACUAN KERJA (KAK)<br />KEGIATAN {judul} PADA {nm}<br />TAHUN ANGGARAN {t.tahun}
        </div>
        <H n="A">LATAR BELAKANG</H>
        <p style={P}>{k.latar_belakang}{k.lokasi ? ` Lokasi pekerjaan: ${k.lokasi}.` : ""} Kerusakan termasuk kategori <b>ringan</b>.</p>
        <H n="B">MAKSUD DAN TUJUAN</H>
        <table style={{ marginLeft: 18, lineHeight: 1.6 }}><tbody>
          <tr><td style={{ width: 70, verticalAlign: "top" }}>Maksud</td><td style={{ verticalAlign: "top" }}>: {k.maksud}</td></tr>
          <tr><td style={{ verticalAlign: "top" }}>Tujuan</td><td style={{ verticalAlign: "top" }}>: {k.tujuan}</td></tr>
        </tbody></table>
        <H n="C">SPESIFIKASI TEKNIS</H>
        <table style={{ marginLeft: 18, lineHeight: 1.6 }}><tbody>
          <tr><td style={{ width: 140 }}>Jenis bahan</td><td>: {k.spesifikasi || "-"}</td></tr>
          <tr><td style={{ verticalAlign: "top" }}>Metode pekerjaan</td><td>: {k.metode || "-"}</td></tr>
          <tr><td>Volume pekerjaan</td><td>: {k.volume_pekerjaan || "-"}</td></tr>
        </tbody></table>
        <H n="D">JADWAL PELAKSANAAN</H>
        <p style={P}>{k.jadwal}.</p>
        <H n="E">RENCANA ANGGARAN BIAYA</H>
        <p style={P}>Rencana pelaksanaan akan dibiayai Dana Bantuan Operasional Satuan Pendidikan (BOSP) Tahun {t.tahun} dengan rekening belanja:</p>
        <ol style={{ marginLeft: 36, lineHeight: 1.6, listStyle: "decimal" }}>
          <li>Belanja Bahan-Bahan Bangunan dan Konstruksi ({REK_BAHAN_BANGUNAN}) sejumlah {rp(sub("A"))}</li>
          <li>Belanja Jasa Tenaga Penanganan Prasarana dan Sarana Umum / Upah Tukang ({REK_UPAH_TUKANG}) sejumlah {rp(sub("B"))}</li>
          {sub("C") > 0 && <li>{k.rekening_alat_nama} ({k.rekening_alat}) sejumlah {rp(sub("C"))}</li>}
        </ol>
        <p style={P}>Anggaran biaya kegiatan {k.judul} tertuang pada Rencana Kegiatan dan Anggaran Sekolah pada Sub Program {k.sub_program || "Pemeliharaan Sarana dan Prasarana Sekolah"} kegiatan {k.kegiatan_uraian || "-"}.</p>
        <p style={{ fontWeight: "bold", textAlign: "center", marginTop: 10 }}>RENCANA ANGGARAN BIAYA KEGIATAN {judul} PADA {nm}</p>
        <table className="lap" style={{ marginTop: 4 }}>
          <thead><tr><th style={{ width: 30 }}>No</th><th>Uraian Pekerjaan / Bahan</th><th style={{ width: 60 }}>Volume</th><th style={{ width: 60 }}>Satuan</th><th style={{ width: 110 }}>Harga Satuan (Rp)</th><th style={{ width: 110 }}>Total (Rp)</th></tr></thead>
          <tbody>
            {["A", "B", "C"].filter((g) => rin.some((r) => r.kelompok === g)).map((g) => [
              <tr key={g}><td className="c"><b>{g}</b></td><td colSpan={4}><b>{KELOMPOK_KAK[g]}</b></td><td className="r"><b>{angka(sub(g))}</b></td></tr>,
              ...rin.filter((r) => r.kelompok === g).map((r, i) => (
                <tr key={g + i}><td className="c">{i + 1}</td><td>{r.uraian}</td><td className="c">{angka(r.volume)}</td><td className="c">{r.satuan}</td><td className="r">{angka(r.harga)}</td><td className="r">{angka(Number(r.volume) * Number(r.harga))}</td></tr>
              )),
            ])}
            <tr><td /><td colSpan={4}><b>TOTAL ESTIMASI</b></td><td className="r"><b>{angka(total)}</b></td></tr>
          </tbody>
        </table>
        <p style={{ fontSize: 11 }}>Terbilang: <i>{terbilang(total)}</i>. *OH = Orang Hari. Batas nilai perbaikan ringan Rp {angka(s.batas_perbaikan || 17400000)} (Pergub Jatim No. 52 Tahun 2024).</p>
        <table style={{ width: "100%", marginTop: 18 }}><tbody><tr><td style={{ width: "55%" }} />
          <td style={{ textAlign: "center" }}>
            {s.kota_ttd || "........"}, {k.tgl ? tgl(k.tgl) : "...................."}<br />KEPALA SEKOLAH<br />{nm}
            <div style={{ height: 66 }} />
            <b><u>{s.kepsek_nama || "NAMA"}</u></b><br />NIP/NIY. {s.kepsek_nip || "........................"}
          </td></tr></tbody></table>
      </div>
      <div className="sheet" style={{ fontSize: 12.5 }}>
        <p style={{ fontWeight: "bold" }}>Lampiran dokumen foto:</p>
        {[["Foto rencana tempat/lokasi yang akan direnovasi", k.foto_lokasi], ["Foto kondisi sarana yang akan direnovasi dari Dapodik", k.foto_dapodik]].map(([l, f]) => (
          <div key={l} style={{ marginTop: 12 }}>
            <p>{l}</p>
            <div style={{ border: "1px solid #000", height: 105 * 3, display: "grid", placeItems: "center", marginTop: 4 }}>
              {f ? <img src={f} alt={l} style={{ maxWidth: "100%", maxHeight: 310, objectFit: "contain" }} /> : <span style={{ color: "#94a3b8" }}>tempel foto di sini</span>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
