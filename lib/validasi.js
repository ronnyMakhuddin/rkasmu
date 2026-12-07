import { q } from "./db";

/** Validasi RKAS terhadap batas komponen Permendikdasmen 8/2026 Pasal 42. */
export async function validasiRkas(tahunId, sekolah) {
  const [rekap] = await Promise.all([
    q(`SELECT r.komponen, sd.kode AS sumber, sum(r.jumlah) AS total, sum(CASE WHEN r.is_buku THEN r.jumlah ELSE 0 END) AS buku
       FROM rkas_item r LEFT JOIN sumber_dana sd ON sd.id = r.sumber_dana_id
       WHERE r.tahun_id=$1 GROUP BY 1,2`, [tahunId]),
  ]);
  const pagu = await q("SELECT kode, sum(pagu) AS pagu FROM sumber_dana WHERE tahun_id=$1 GROUP BY kode", [tahunId]);
  const lewat = await q("SELECT count(*)::int AS n FROM rkas_item WHERE tahun_id=$1 AND harga_maks > 0 AND harga_satuan > harga_maks", [tahunId]);

  const paguReg = Number(pagu.find((p) => p.kode === "BOSP_REG")?.pagu || 0);
  const reg = rekap.filter((r) => r.sumber === "BOSP_REG");
  const sumK = (k) => reg.filter((r) => r.komponen === k).reduce((a, b) => a + Number(b.total), 0);
  const buku = reg.reduce((a, b) => a + Number(b.buku), 0);
  const totalRkas = rekap.reduce((a, b) => a + Number(b.total), 0);
  const totalPagu = pagu.reduce((a, b) => a + Number(b.pagu), 0);
  const honorMax = sekolah?.status === "negeri" ? 20 : 40;
  const pct = (v) => (paguReg ? (v / paguReg) * 100 : 0);

  const cek = [];
  if (paguReg > 0) {
    cek.push({ ok: pct(buku) >= 10, label: `Pengadaan buku perpustakaan minimal 10% BOS Reguler`, nilai: `${pct(buku).toFixed(1)}%`, dasar: "Pasal 42 ayat (2)" });
    cek.push({ ok: pct(sumK("h")) <= 20, label: `Pemeliharaan sarana prasarana maksimal 20%`, nilai: `${pct(sumK("h")).toFixed(1)}%`, dasar: "Pasal 42 ayat (3)" });
    cek.push({ ok: pct(sumK("l")) <= honorMax, label: `Pembayaran honor maksimal ${honorMax}% (${sekolah?.status || "swasta"})`, nilai: `${pct(sumK("l")).toFixed(1)}%`, dasar: "Pasal 42 ayat (4)" });
  } else {
    cek.push({ ok: false, label: "Pagu BOSP Reguler belum diisi", nilai: "-", dasar: "Pagu & Sumber Dana" });
  }
  cek.push({ ok: Math.round(totalRkas) === Math.round(totalPagu) && totalPagu > 0, label: "Total RKAS sama dengan total pagu (seimbang)", nilai: `${Math.round(totalRkas).toLocaleString("id-ID")} / ${Math.round(totalPagu).toLocaleString("id-ID")}`, dasar: "Pasal 51" });
  cek.push({ ok: lewat[0].n === 0, label: "Harga satuan tidak melebihi harga maksimal referensi", nilai: `${lewat[0].n} item melebihi`, dasar: "Referensi HPS ARKAS" });
  return { cek, paguReg, totalRkas, totalPagu, rekap };
}
