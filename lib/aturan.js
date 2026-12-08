// Ketentuan tambahan Cabang Dinas Pendidikan (penyusunan RKAS BOSP 2027).

/** Belanja yang tidak boleh dianggarkan. */
export const LARANGAN = [
  { label: "Cetak sampul raport", re: /(sampul|cover|map)\s*(buku\s*)?(rapor|raport)|(rapor|raport).*(sampul|cover)/i },
  { label: "Cetak sampul ijazah", re: /(sampul|cover|map)\s*ijazah|ijazah.*(sampul|cover|map)/i },
  { label: "Cetak ijazah", re: /(cetak|pencetakan|percetakan|blangko|blanko)\s*ijazah|ijazah.*(cetak)/i },
  { label: "Cetak kalender", re: /kalender|kalendar/i, butuhCetak: true },
];

export function cekLarangan(uraian = "", rekeningNama = "") {
  const t = `${uraian}`;
  for (const l of LARANGAN) {
    if (!l.re.test(t)) continue;
    if (l.butuhCetak && !/cetak|print|dinding|meja/i.test(`${t} ${rekeningNama}`)) continue;
    return l.label;
  }
  return null;
}

// Perbaikan bangunan kategori RINGAN — batas nilai kapitalisasi Pergub Jatim No. 52 Tahun 2024
export const REK_BAHAN_BANGUNAN = "5.1.02.01.01.0001";
export const REK_UPAH_TUKANG = "5.1.02.02.01.0016";
export const REK_PERBAIKAN = [REK_BAHAN_BANGUNAN, REK_UPAH_TUKANG];
export const BATAS_PERBAIKAN = 17400000;
export const KELOMPOK_KAK = { A: "Bahan / Material", B: "Tenaga Kerja (Upah)", C: "Alat Penunjang" };

// Tahapan normatif penyusunan RKAS BOSP
export const TAHAP_PENYUSUNAN = [
  { key: "rapor", label: "Tinjauan Rapor Pendidikan oleh Tim BOSP sekolah & Kepala Sekolah" },
  { key: "evaluasi", label: "Evaluasi penggunaan BOSP tahun berjalan" },
  { key: "telaah", label: "Telaah kebutuhan riil satuan pendidikan" },
  { key: "rapat", label: "Rapat pembahasan RKAS bersama Kepala Sekolah, Tim BOSP, Komite Sekolah & warga sekolah" },
  { key: "foto", label: "Dokumentasi foto rapat pembahasan disimpan" },
  { key: "notulen", label: "Notulen & daftar hadir hasil pembahasan disimpan (untuk uji fisik auditor)" },
];
