import ExcelJS from "exceljs";
import { getSession } from "@/lib/auth";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { getRencana } from "@/lib/rencana-data";
import { angkaSkor, tahunRkjm } from "@/lib/rencana";
import { BULAN } from "@/lib/constants";
import { CAPAIAN } from "@/lib/tahapan";

function lembar(wb, nama, judul, kolom, baris) {
  const ws = wb.addWorksheet(nama, { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToHeight: 0 } });
  for (const x of judul) ws.addRow([x]).font = { bold: true };
  ws.addRow([]);
  const h = ws.addRow(kolom.map(([k]) => k));
  baris.forEach((b) => ws.addRow(b));
  kolom.forEach(([, lebar], i) => { ws.getColumn(i + 1).width = lebar; });
  const garis = { style: "thin", color: { argb: "FFCBD5E1" } };
  ws.eachRow((r, n) => {
    if (n < h.number) return;
    for (let i = 1; i <= kolom.length; i++) {
      const c = r.getCell(i);
      c.border = { top: garis, left: garis, bottom: garis, right: garis };
      c.alignment = { vertical: "top", wrapText: true };
      if (kolom[i - 1][2]) c.numFmt = kolom[i - 1][2];
      if (n === h.number) { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF047857" } }; }
    }
  });
}

/** Unduh RKJM dan RKT tahun aktif sebagai Excel. */
export async function GET(req) {
  if (!(await getSession())) return Response.redirect(new URL("/login", req.url));
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const { rkjm, kelompok } = await getRencana(t);
  const th = tahunRkjm(rkjm?.tahun_awal || t.tahun);
  const nilai = (v) => angkaSkor(v) ?? v;
  const wb = new ExcelJS.Workbook();
  lembar(wb, "RKJM", [`RKJM ${s.nama}`, `Periode ${th[0]}–${th[3]}`], [["No", 6], ["Indikator", 32], ["Program", 60], ["Capaian", 12], ["Kondisi Awal", 13], ...th.map((x) => [`Target ${x}`, 12]), ["Penanggung Jawab", 24]],
    (rkjm?.program || []).map((p, i) => [i + 1, `${p.kode} ${p.indikator}`.trim(), p.program, CAPAIAN[p.capaian] || "", nilai(p.awal), ...p.target.map(nilai), p.pj]));
  lembar(wb, `RKT ${t.tahun}`, [`RKT ${s.nama}`, `Tahun ${t.tahun}`],
    [["No", 6], ["Identifikasi", 30], [`Target ${t.tahun}`, 12], ["Akar Masalah", 40], ["Kegiatan Benahi", 45], ["Penjelasan Implementasi", 45], ["Mulai", 12], ["Selesai", 12], ["Penanggung Jawab", 24], ["Butuh Biaya", 10], ["Kebutuhan (Rp)", 16, "#,##0"], ["Di RKAS (Rp)", 16, "#,##0"]],
    kelompok.flatMap((p) => p.kegiatan.map((k) => [`${p.kode} ${p.indikator}`.trim(), nilai(p.sasaran), k.akar || p.akar, k.kegiatan, k.penjelasan, BULAN[k.mulai - 1] || "", BULAN[k.selesai - 1] || "", k.pj, k.biaya ? "Ya" : "Tidak", k.telaah, k.rkas])).map((b, i) => [i + 1, ...b]));
  return new Response(Buffer.from(await wb.xlsx.writeBuffer()), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="RKJM-RKT-${t.tahun}.xlsx"`, "Cache-Control": "no-store" },
  });
}
