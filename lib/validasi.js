import { q } from "./db";
import { cekLarangan, REK_PERBAIKAN, BATAS_PERBAIKAN } from "./aturan";
import { getTahapan } from "./penyusunan";
import { getRencana } from "./rencana-data";

/** Validasi RKAS terhadap batas komponen Permendikdasmen 8/2026 Pasal 42. */
export async function validasiRkas(tahunId, sekolah, tahun = null) {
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

  // Ketentuan Cabang Dinas 2027
  const items = await q(`SELECT r.id, r.uraian, r.rekening_kode, r.kak_id, r.jumlah, rr.nama AS rekening_nama FROM rkas_item r LEFT JOIN ref_rekening rr ON rr.kode=r.rekening_kode WHERE r.tahun_id=$1`, [tahunId]);
  const dilarang = items.filter((i) => cekLarangan(i.uraian, i.rekening_nama));
  cek.push({ ok: dilarang.length === 0, label: "Tidak menganggarkan cetak sampul raport/ijazah, cetak ijazah, cetak kalender", nilai: dilarang.length ? dilarang.map((i) => i.uraian).join("; ") : "0 item", dasar: "Ketentuan Cabdin 2027" });
  const tanpaKak = items.filter((i) => REK_PERBAIKAN.includes(i.rekening_kode) && !i.kak_id);
  cek.push({ ok: tanpaKak.length === 0, label: "Belanja bahan bangunan & upah tukang dianggarkan melalui KAK perbaikan ringan", nilai: `${tanpaKak.length} item tanpa KAK`, dasar: "KAK ditandatangani Kepsek" });
  const batas = Number(sekolah?.batas_perbaikan || BATAS_PERBAIKAN);
  const perKak = {};
  for (const i of items) if (i.kak_id) perKak[i.kak_id] = (perKak[i.kak_id] || 0) + Number(i.jumlah);
  const lebih = Object.values(perKak).filter((v) => v > batas).length;
  cek.push({ ok: lebih === 0, label: `Nilai tiap perbaikan bangunan maks. Rp ${batas.toLocaleString("id-ID")} (kategori ringan)`, nilai: `${lebih} KAK melebihi`, dasar: "Pergub Jatim 52/2024" });
  if (tahun) {
    const { tahap, selesai, kebutuhan, masuk } = await getTahapan(tahun);
    cek.push({ ok: selesai === tahap.length, label: "Tahapan penyusunan RKAS terdokumentasi", nilai: `${selesai}/${tahap.length} tahap`, dasar: "Rapor Pendidikan → rapat bersama Komite" });
    const tinggi = kebutuhan.filter((k) => k.prioritas === "tinggi");
    const belum = tinggi.filter((k) => !masuk[k.id]).length;
    if (tinggi.length) cek.push({ ok: belum === 0, label: "Kebutuhan prioritas tinggi hasil telaah sudah dianggarkan", nilai: `${belum} dari ${tinggi.length} belum masuk RKAS`, dasar: "Telaah kebutuhan riil" });
    const berbiaya = (await getRencana(tahun)).kelompok.flatMap((p) => p.kegiatan).filter((k) => k.biaya);
    // Kegiatan dengan kode ARKAS yang sama memakai belanja yang sama, jadi cukup dianggarkan sekali.
    const kodeMasuk = new Set(berbiaya.filter((k) => k.rkas && k.kegiatan_kode).map((k) => k.kegiatan_kode));
    const kosong = berbiaya.filter((k) => !k.rkas && !kodeMasuk.has(k.kegiatan_kode)).length;
    if (berbiaya.length) cek.push({ ok: kosong === 0, label: "Kegiatan RKT yang berbiaya sudah dianggarkan", nilai: `${kosong} dari ${berbiaya.length} belum masuk RKAS`, dasar: "Permendikbudristek 47/2023 Pasal 5" });
  }
  return { cek, paguReg, totalRkas, totalPagu, rekap };
}
