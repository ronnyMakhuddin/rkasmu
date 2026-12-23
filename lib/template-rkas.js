import ExcelJS from "exceljs";
import { q } from "./db";
import { getSumberDana } from "./tahun";
import { BULAN, KOMPONEN } from "./constants";
import { REK_PERBAIKAN } from "./aturan";
import { KOLOM, MAKS_BARIS } from "./import-rkas";

const HIJAU = "FF047857";
const garis = { style: "thin", color: { argb: "FFCBD5E1" } };
const kotak = { top: garis, left: garis, bottom: garis, right: garis };

function judulTabel(row) {
  row.height = 32;
  row.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HIJAU } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = kotak;
  });
}

function sheetReferensi(wb, nama, kolom, baris) {
  const ws = wb.addWorksheet(nama, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = kolom.map(([header, width]) => ({ header, width }));
  ws.addRows(baris);
  judulTabel(ws.getRow(1));
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: kolom.length } };
  return ws;
}

/** Workbook template import RKAS: lembar isian + referensi untuk dropdown. */
export async function buatTemplateRkas(tahun) {
  const [kegiatan, rekening, barang, sumber] = await Promise.all([
    q("SELECT kode, sub_program, uraian, komponen FROM ref_kegiatan ORDER BY sub_program, kode"),
    q("SELECT kode, nama, blok FROM ref_rekening ORDER BY blok, kode"),
    q("SELECT id, kode_rekening, nama, satuan, harga_maks FROM ref_barang ORDER BY nama, id"),
    getSumberDana(tahun.id),
  ]);
  // Rekening perbaikan bangunan hanya boleh lewat KAK, jadi tidak ditawarkan.
  const rekBoleh = rekening.filter((r) => !REK_PERBAIKAN.includes(r.kode));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("RKAS", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = KOLOM.map((k) => ({ header: k.wajib ? `${k.judul} *` : k.judul, width: k.lebar }));
  judulTabel(ws.getRow(1));

  const huruf = Object.fromEntries(KOLOM.map((k, i) => [k.key, ws.getColumn(i + 1).letter]));
  const daftar = (rumus) => ({ type: "list", allowBlank: true, formulae: [rumus], showErrorMessage: false });
  const validasi = {
    kegiatan: daftar(`'Ref Kegiatan'!$A$2:$A$${kegiatan.length + 1}`),
    rekening: daftar(`'Ref Rekening'!$A$2:$A$${rekBoleh.length + 1}`),
    sumber: sumber.length ? daftar(`'Ref Pilihan'!$A$2:$A$${sumber.length + 1}`) : null,
    bulan: daftar("'Ref Pilihan'!$B$2:$B$13"),
    tahap: daftar('"1,2"'),
    buku: daftar('"Ya,Tidak"'),
  };
  const AKHIR = 501;
  for (let r = 2; r <= AKHIR; r++) {
    KOLOM.forEach((k, i) => {
      const c = ws.getCell(r, i + 1);
      c.border = kotak;
      c.alignment = { vertical: "top", wrapText: ["uraian", "spesifikasi", "keterangan"].includes(k.key) };
      if (["volume", "harga", "jumlah"].includes(k.key)) c.numFmt = "#,##0.##";
      if (["harga", "jumlah"].includes(k.key)) c.numFmt = "#,##0";
      if (["kegiatan", "rekening", "barang"].includes(k.key)) c.numFmt = "@";
      if (validasi[k.key]) c.dataValidation = validasi[k.key];
      if (k.key === "jumlah") {
        c.value = { formula: `IF(OR(${huruf.volume}${r}="",${huruf.harga}${r}=""),"",${huruf.volume}${r}*${huruf.harga}${r})`, result: "" };
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
      }
    });
  }

  const pt = wb.addWorksheet("Petunjuk");
  pt.columns = [{ width: 24 }, { width: 100 }];
  pt.addRow([`Template Import RKAS — Tahun Anggaran ${tahun.tahun}`]).font = { bold: true, size: 14 };
  pt.addRow([]);
  [
    "Isi lembar RKAS, satu baris untuk satu rincian belanja. Jangan mengubah baris judul.",
    "Kode Kegiatan, Kode Rekening, Sumber Dana, dan Bulan dipilih dari dropdown. Boleh juga menempel kodenya saja.",
    "Simpan sebagai .xlsx, lalu unggah di menu Penyusunan RKAS → Import Excel. Hasil pemeriksaan tampil dulu sebelum disimpan.",
    "Belanja bulanan (mis. honor atau internet) ditulis satu baris per bulan; salin barisnya lalu ganti bulannya.",
    "Belanja bahan bangunan dan upah tukang tidak diimport, tetapi diisi di menu KAK Perbaikan Bangunan.",
    "Tidak boleh dianggarkan: cetak sampul raport, cetak sampul ijazah, cetak ijazah, cetak kalender.",
    `Maksimal ${MAKS_BARIS.toLocaleString("id-ID")} baris per file.`,
  ].forEach((t, i) => pt.addRow([`${i + 1}.`, t]));
  pt.addRow([]);
  judulTabel(pt.addRow(["Kolom", "Cara mengisi"]));
  for (const k of KOLOM) pt.addRow([k.wajib ? `${k.judul} *` : k.judul, k.petunjuk]);
  pt.addRow([]);
  pt.addRow(["Contoh isian"]).font = { bold: true };
  const contohKeg = kegiatan.find((k) => k.komponen === "e") || kegiatan[0];
  const contohBrg = barang.find((b) => /^kertas hvs/i.test(b.nama)) || barang[0];
  if (contohKeg && contohBrg) {
    const rek = rekening.find((r) => r.kode === contohBrg.kode_rekening);
    const contoh = {
      kegiatan: `${contohKeg.kode} ${contohKeg.uraian}`, rekening: `${contohBrg.kode_rekening} ${rek?.nama || ""}`, barang: contohBrg.id, uraian: contohBrg.nama,
      volume: 10, satuan: contohBrg.satuan, harga: Number(contohBrg.harga_maks), sumber: sumber[0]?.nama || "BOSP Reguler", bulan: "Januari",
    };
    for (const k of KOLOM) if (contoh[k.key] !== undefined) pt.addRow([k.judul, contoh[k.key]]).getCell(2).alignment = { horizontal: "left", wrapText: true };
  }
  pt.eachRow((r) => { r.getCell(2).alignment = { ...r.getCell(2).alignment, vertical: "top", wrapText: true }; });

  const nmKomp = Object.fromEntries(KOMPONEN.map((k) => [k.kode, `${k.kode}. ${k.nama}`]));
  sheetReferensi(wb, "Ref Kegiatan", [["Kode & Kegiatan", 90], ["Sub Program", 55], ["Komponen", 55]],
    kegiatan.map((k) => [`${k.kode} ${k.uraian}`, k.sub_program, nmKomp[k.komponen] || ""]));
  sheetReferensi(wb, "Ref Rekening", [["Kode & Rekening", 90], ["Blok", 10]], rekBoleh.map((r) => [`${r.kode} ${r.nama}`, r.blok]));
  sheetReferensi(wb, "Ref Barang", [["ID Barang", 28], ["Nama Barang/Jasa", 80], ["Satuan", 14], ["Harga Maksimal", 18], ["Kode Rekening", 22]],
    barang.map((b) => [b.id, b.nama, b.satuan, Number(b.harga_maks || 0), b.kode_rekening])).getColumn(4).numFmt = "#,##0";
  sheetReferensi(wb, "Ref Pilihan", [["Sumber Dana", 40], ["Bulan", 16]],
    Array.from({ length: Math.max(sumber.length, 12) }, (_, i) => [sumber[i]?.nama ?? null, BULAN[i] ?? null]));

  return Buffer.from(await wb.xlsx.writeBuffer());
}
