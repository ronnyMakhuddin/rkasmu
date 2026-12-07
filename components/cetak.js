import { tgl, rp, angka, terbilang } from "@/lib/format";

export function Kop({ s, judul, sub }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, borderBottom: "3px double #000", paddingBottom: 6 }}>
        {s.logo_url ? (
          <img src={`/api/logo?v=${new Date(s.updated_at || 0).getTime()}`} alt="Logo" style={{ width: 72, height: 72, objectFit: "contain" }} />
        ) : (
          <div style={{ width: 62, height: 62, border: "2px solid #000", borderRadius: "50%", display: "grid", placeItems: "center", fontWeight: "bold", fontSize: 11, textAlign: "center", lineHeight: 1.1 }}>SMK<br />MU</div>
        )}
        <div style={{ flex: 1, textAlign: "center" }}>
          {s.yayasan && <div style={{ fontSize: 13, fontWeight: "bold" }}>{s.yayasan.toUpperCase()}</div>}
          <div style={{ fontSize: 18, fontWeight: "bold", letterSpacing: 1 }}>{(s.nama || "SMK MAMBAUL ULUM").toUpperCase()}</div>
          <div style={{ fontSize: 11 }}>
            {[s.alamat, s.desa, s.kecamatan && `Kec. ${s.kecamatan}`, s.kabupaten, s.kode_pos].filter(Boolean).join(", ")}
          </div>
          <div style={{ fontSize: 11 }}>{[s.npsn && `NPSN ${s.npsn}`, s.telepon && `Telp. ${s.telepon}`, s.email].filter(Boolean).join(" · ")}</div>
        </div>
        <div style={{ width: s.logo_url ? 72 : 62 }} />
      </div>
      {judul && <div style={{ textAlign: "center", marginTop: 10, fontWeight: "bold", fontSize: 14, textDecoration: "underline" }}>{judul}</div>}
      {sub && <div style={{ textAlign: "center", fontSize: 12 }}>{sub}</div>}
    </div>
  );
}

export function Ttd({ items, kota, tanggal }) {
  return (
    <table style={{ width: "100%", marginTop: 22, pageBreakInside: "avoid" }}>
      <tbody>
        <tr>
          {items.map((it, i) => (
            <td key={i} style={{ textAlign: "center", verticalAlign: "top", width: `${100 / items.length}%` }}>
              <div>{i === items.length - 1 && kota !== false ? `${kota || "........"}, ${tanggal ? tgl(tanggal) : "......................"}` : <>&nbsp;</>}</div>
              <div>{it.atas || <>&nbsp;</>}</div>
              <div>{it.jabatan}</div>
              <div style={{ height: 62 }} />
              <div style={{ fontWeight: "bold", textDecoration: "underline" }}>{it.nama || "(.................................)"}</div>
              {it.nip !== undefined && <div>{it.nip ? `NIP/NIY. ${it.nip}` : "NIP/NIY. ........................"}</div>}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

export function Identitas({ s, t, extra = [] }) {
  const rows = [["Nama Sekolah", s.nama], ["NPSN", s.npsn], ["Alamat", [s.alamat, s.kecamatan, s.kabupaten].filter(Boolean).join(", ")], ["Tahun Anggaran", t?.tahun], ...extra];
  return (
    <table style={{ marginBottom: 8 }}>
      <tbody>{rows.map(([a, b]) => <tr key={a}><td style={{ paddingRight: 8 }}>{a}</td><td>: {b || "-"}</td></tr>)}</tbody>
    </table>
  );
}

export function CapLunas() {
  return (
    <div style={{ display: "inline-block", border: "3px solid #b91c1c", color: "#b91c1c", padding: "2px 14px", fontWeight: 900, fontSize: 20, letterSpacing: 4, transform: "rotate(-8deg)", borderRadius: 6, opacity: 0.85 }}>
      LUNAS
    </div>
  );
}

/** Kwitansi pembayaran — bukti pengeluaran sah (asli, bertanggal, nominal & terbilang, ttd, stempel, LUNAS). */
export function Kwitansi({ s, b, blank = false }) {
  const pajak = blank ? 0 : ["ppn", "pph21", "pph22", "pph23", "pph4"].reduce((a, k) => a + Number(b[k] || 0), 0);
  const L = (label, val, opts = {}) => (
    <tr><td style={{ width: 150, padding: "5px 0", verticalAlign: "top" }}>{label}</td><td style={{ width: 10, verticalAlign: "top" }}>:</td>
      <td style={{ borderBottom: "1px dotted #000", padding: "5px 4px", ...opts }}>{val || <>&nbsp;</>}</td></tr>
  );
  return (
    <div className="sheet half" style={{ position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ fontSize: 11, display: "flex", gap: 8 }}>
          {s.logo_url && <img src={`/api/logo?v=${new Date(s.updated_at || 0).getTime()}`} alt="" style={{ width: 46, height: 46, objectFit: "contain" }} />}
          <div>
          <b>{(s.nama || "SMK Mambaul Ulum").toUpperCase()}</b><br />
          {blank ? "Kode Kegiatan : ................" : <>Kode Kegiatan : {b.kegiatan_kode || "-"}</>}<br />
          {blank ? "Kode Rekening : ................" : <>Kode Rekening : {b.rekening_kode || "-"}</>}<br />
          Sumber Dana : {blank ? "BOSP / BPOPP / ........" : b.sumber_nama || "-"}
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 11 }}>No. BKU : {blank ? "......" : b.no_urut}<br />No. Bukti : {blank ? "............" : b.no_bukti}</div>
      </div>
      <div style={{ textAlign: "center", fontSize: 22, fontWeight: 900, letterSpacing: 8, margin: "10px 0 8px" }}>KWITANSI</div>
      <table style={{ width: "100%", fontSize: 13 }}>
        <tbody>
          {L("Sudah terima dari", blank ? `Bendahara BOS ${s.nama || "SMK Mambaul Ulum"}` : `Bendahara BOS ${s.nama || "SMK Mambaul Ulum"}`)}
          {L("Uang sebanyak", blank ? "" : <i style={{ fontWeight: "bold" }}>## {terbilang(b.nominal)} ##</i>, { background: "#f1f5f9" })}
          {L("Untuk pembayaran", blank ? "" : b.uraian)}
          {!blank && pajak > 0 && L("Potongan pajak", ["ppn", "pph21", "pph22", "pph23", "pph4"].filter((k) => Number(b[k]) > 0).map((k) => `${k.toUpperCase().replace("PPH", "PPh ")} ${rp(b[k])}`).join("; ") + ` · Diterima bersih ${rp(Number(b.nominal) - pajak)}`)}
        </tbody>
      </table>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 14 }}>
        <div>
          <div style={{ border: "2px solid #000", padding: "6px 14px", fontSize: 18, fontWeight: "bold", display: "inline-block", minWidth: 200, background: "#f8fafc" }}>
            Rp {blank ? "" : angka(b.nominal)},-
          </div>
          {!blank && <div style={{ marginTop: 10 }}><CapLunas /></div>}
        </div>
        <div style={{ textAlign: "center", minWidth: 220 }}>
          <div>{s.kota_ttd || "........"}, {blank ? "...................." : tgl(b.tgl || b.tanggal)}</div>
          <div>Yang menerima,</div>
          <div style={{ height: 58, display: "grid", placeItems: "center", fontSize: 9, color: "#64748b" }}>{(blank || Number(b.nominal) > 5000000) ? "materai Rp10.000 + stempel" : "ttd + stempel"}</div>
          <div style={{ fontWeight: "bold", textDecoration: "underline" }}>{blank ? "(.................................)" : b.penerima || "(.................................)"}</div>
        </div>
      </div>
      <table style={{ width: "100%", marginTop: 14, fontSize: 12, textAlign: "center" }}>
        <tbody>
          <tr><td>Setuju dibayar,<br />Kepala Sekolah</td><td>Lunas dibayar tgl. {blank ? "............" : tgl(b.tgl || b.tanggal)}<br />Bendahara BOS</td><td>Barang/jasa telah diterima<br />Pengurus Barang / Penerima</td></tr>
          <tr style={{ height: 52 }}><td /><td /><td /></tr>
          <tr style={{ fontWeight: "bold", textDecoration: "underline" }}>
            <td>{s.kepsek_nama || "(..........................)"}</td><td>{s.bendahara_nama || "(..........................)"}</td><td>{s.pengurus_barang_nama || "(..........................)"}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Nota/faktur pembelian dari toko/penyedia untuk lampiran SPJ. */
export function Nota({ s, b, rincian, blank = false }) {
  const lines = blank ? Array.from({ length: 10 }, () => null) : rincian.length ? rincian : [{ uraian: b.uraian, volume: 1, satuan: "", harga_satuan: b.nominal, jumlah: b.nominal }];
  const total = blank ? 0 : lines.reduce((a, r) => a + Number(r.jumlah ?? Number(r.volume) * Number(r.harga_satuan)), 0);
  return (
    <div className="sheet half">
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #000", paddingBottom: 6 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: "bold" }}>{blank ? "NAMA TOKO / PENYEDIA ......................" : (b.penerima || "NAMA TOKO / PENYEDIA").toUpperCase()}</div>
          <div style={{ fontSize: 11 }}>{blank ? "Alamat ........................................  Telp. ..................." : b.penerima_alamat || "Alamat ......................................"}</div>
          <div style={{ fontSize: 11 }}>NPWP: {blank ? "......................" : b.penerima_npwp || "-"}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 3 }}>NOTA</div>
          <div style={{ fontSize: 11 }}>No. {blank ? "............" : b.no_bukti}</div>
          <div style={{ fontSize: 11 }}>Tanggal: {blank ? "............" : tgl(b.tgl || b.tanggal)}</div>
        </div>
      </div>
      <div style={{ margin: "6px 0", fontSize: 12 }}>Kepada Yth. <b>Bendahara BOS {s.nama || "SMK Mambaul Ulum"}</b>{s.alamat ? `, ${s.alamat}` : ""}</div>
      <table className="lap">
        <thead><tr><th style={{ width: 30 }}>No</th><th>Nama Barang / Jasa</th><th style={{ width: 60 }}>Banyak</th><th style={{ width: 60 }}>Satuan</th><th style={{ width: 100 }}>Harga Satuan</th><th style={{ width: 110 }}>Jumlah (Rp)</th></tr></thead>
        <tbody>
          {lines.map((r, i) => (
            <tr key={i} style={{ height: 20 }}>
              <td className="c">{blank ? "" : i + 1}</td><td>{r?.uraian}</td><td className="c">{r ? angka(r.volume) : ""}</td><td className="c">{r?.satuan}</td>
              <td className="r">{r ? angka(r.harga_satuan) : ""}</td><td className="r">{r ? angka(r.jumlah ?? Number(r.volume) * Number(r.harga_satuan)) : ""}</td>
            </tr>
          ))}
          <tr><td colSpan={5} className="r"><b>TOTAL</b></td><td className="r"><b>{blank ? "" : angka(total)}</b></td></tr>
        </tbody>
      </table>
      <div style={{ marginTop: 4, fontSize: 12 }}>Terbilang: <i>{blank ? "..............................................................................................." : terbilang(total)}</i></div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 12 }}>
        <div style={{ textAlign: "center", minWidth: 180 }}>Penerima Barang,<div style={{ height: 50 }} /><b><u>{s.pengurus_barang_nama || "(..........................)"}</u></b></div>
        <div style={{ alignSelf: "center" }}>{!blank && <CapLunas />}</div>
        <div style={{ textAlign: "center", minWidth: 180 }}>Hormat kami,<div style={{ height: 50, display: "grid", placeItems: "center", fontSize: 9, color: "#64748b" }}>ttd + stempel toko</div><b><u>{blank ? "(..........................)" : b.penerima || "(..........................)"}</u></b></div>
      </div>
      <div style={{ fontSize: 9, marginTop: 6, color: "#475569" }}>Catatan: nota wajib asli, bertanggal sesuai transaksi, ditandatangani & distempel penyedia. Nominal sama dengan kwitansi dan BKU.</div>
    </div>
  );
}
