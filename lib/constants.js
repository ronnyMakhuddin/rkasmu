// Komponen penggunaan Dana BOS Reguler — Permendikdasmen No. 8 Tahun 2026 Pasal 42 ayat (1)
export const KOMPONEN = [
  { kode: "a", nama: "Penerimaan Murid Baru", match: "Penerimaan Murid Baru" },
  { kode: "b", nama: "Pengembangan Perpustakaan", match: "Pengembangan Perpustakaan" },
  { kode: "c", nama: "Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler", match: "Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler" },
  { kode: "d", nama: "Pelaksanaan Kegiatan Asesmen dan Evaluasi Pembelajaran", match: "Pelaksanaan Kegiatan Asesmen dan Evaluasi Pembelajaran" },
  { kode: "e", nama: "Pelaksanaan Administrasi Kegiatan Sekolah", match: "Pelaksanaan Administrasi Kegiatan Sekolah" },
  { kode: "f", nama: "Pengembangan Profesi Guru dan Tenaga Kependidikan", match: "Pengembangan Profesi Guru dan Tenaga Kependidikan" },
  { kode: "g", nama: "Pembiayaan Langganan Daya dan Jasa", match: "Pembiayaan Langganan Daya dan Jasa" },
  { kode: "h", nama: "Pemeliharaan Sarana dan Prasarana Sekolah", match: "Pemeliharaan Sarana dan Prasarana Sekolah" },
  { kode: "i", nama: "Penyediaan Alat Multimedia Pembelajaran", match: "Penyediaan Alat Multimedia Pembelajaran" },
  { kode: "j", nama: "Penyelenggaraan Kegiatan Peningkatan Kompetensi Keahlian", match: "Peningkatan Kompetensi Keahlian" },
  { kode: "k", nama: "Penyelenggaraan Kegiatan dalam Mendukung Keterserapan Lulusan", match: "Keterserapan Lulusan" },
  { kode: "l", nama: "Pembayaran Honor", match: "Pembayaran Honor" },
];
export const komponenNama = (k) => KOMPONEN.find((x) => x.kode === k)?.nama || "-";

// Kegiatan khusus SMK (komponen j & k) yang belum ada di referensi SMA ARKAS.
export const KEGIATAN_SMK = [
  { kode: "SMK.J.01", program: "Standar Proses", sub_program: "Peningkatan Kompetensi Keahlian", uraian: "Uji Kompetensi Keahlian (UKK) / Uji Sertifikasi Kompetensi" },
  { kode: "SMK.J.02", program: "Standar Proses", sub_program: "Peningkatan Kompetensi Keahlian", uraian: "Praktik Kerja Lapangan (PKL) / Praktik Kerja Industri" },
  { kode: "SMK.J.03", program: "Standar Proses", sub_program: "Peningkatan Kompetensi Keahlian", uraian: "Pengadaan Bahan Praktik Kompetensi Keahlian" },
  { kode: "SMK.J.04", program: "Standar Proses", sub_program: "Peningkatan Kompetensi Keahlian", uraian: "Kerja Sama dengan Dunia Usaha dan Dunia Industri (DUDI)" },
  { kode: "SMK.K.01", program: "Standar Kompetensi Lulusan", sub_program: "Keterserapan Lulusan", uraian: "Bursa Kerja Khusus (BKK) dan Penelusuran Tamatan" },
  { kode: "SMK.K.02", program: "Standar Kompetensi Lulusan", sub_program: "Keterserapan Lulusan", uraian: "Bimbingan Karier dan Kewirausahaan" },
];

export const SUMBER_DANA = [
  { kode: "BOSP_REG", nama: "BOSP Reguler" },
  { kode: "BOS_KIN", nama: "BOS Kinerja" },
  { kode: "BOS_AFI", nama: "BOS Afirmasi" },
  { kode: "BPOPP", nama: "BPOPP (Provinsi Jawa Timur)" },
  { kode: "BOSDA", nama: "BOSDA" },
  { kode: "SILPA", nama: "Sisa Dana Tahun Lalu (SiLPA)" },
  { kode: "LAIN", nama: "Pendapatan Lain yang Sah" },
];

export const BLOK = {
  BHP: "Barang Habis Pakai",
  BBJ: "Belanja Barang dan Jasa",
  BJJ: "Belanja Jasa",
  BMM: "Belanja Modal Peralatan & Mesin",
  BMA: "Belanja Modal Aset Tetap Lainnya",
  RBM: "Barang Modal",
};

export const JENIS_BKU = {
  penerimaan: { label: "Penerimaan Dana", arah: "debit" },
  pengeluaran: { label: "Belanja / Pengeluaran", arah: "kredit" },
  tarik_tunai: { label: "Penarikan Tunai (Bank → Kas)", arah: "pindah" },
  setor_tunai: { label: "Setor Tunai (Kas → Bank)", arah: "pindah" },
  pajak_pungut: { label: "Penerimaan Pajak (dipungut/dipotong)", arah: "debit" },
  pajak_setor: { label: "Penyetoran Pajak ke Kas Negara", arah: "kredit" },
  bunga: { label: "Bunga / Jasa Giro Bank", arah: "debit" },
  biaya_bank: { label: "Biaya Administrasi / Pajak Bunga Bank", arah: "kredit" },
};

export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// Daftar kelengkapan SPJ fisik (Materi 2 — SPJ & Aset, Cabdin Mojokerto 2026)
export const SPJ_DOKUMEN = [
  { key: "kwitansi", label: "Kwitansi asli: bertanggal, nominal & terbilang sama, ttd + stempel, cap LUNAS", wajib: () => true },
  { key: "nota", label: "Nota/faktur pembelian dari toko/vendor", wajib: (b) => ["BHP", "BMM", "BMA", "BBJ"].includes(b.blok) },
  { key: "bukti_transfer", label: "Bukti transfer / mutasi rekening (transaksi non-tunai)", wajib: (b) => b.media === "bank" },
  { key: "faktur_pajak", label: "Bukti pungut/potong & setor pajak (PPN/PPh, NTPN)", wajib: (b) => b.pajak > 0 },
  { key: "bast", label: "Berita Acara Serah Terima (BAST) bernomor", wajib: (b) => ["BMM", "BMA"].includes(b.blok) },
  { key: "foto", label: "Foto barang fisik (bukan kardus) / foto 0% & 100% pekerjaan", wajib: (b) => ["BMM", "BMA"].includes(b.blok) || b.komponen === "h" },
  { key: "label_aset", label: "Label/kode inventaris aset terpasang", wajib: (b) => ["BMM", "BMA"].includes(b.blok) },
  { key: "sk", label: "SK Kepala Sekolah (panitia/pembina/penugasan)", wajib: (b) => b.komponen === "l" || b.honor },
  { key: "daftar_hadir", label: "Undangan, daftar hadir & notulen kegiatan", wajib: (b) => b.kegiatan },
  { key: "identitas", label: "Fotokopi KTP/NPWP/CV penerima honor/jasa (+ dokumen asli)", wajib: (b) => b.honor },
  { key: "mou", label: "MoU/perjanjian kerja sama yang masih berlaku (jasa pihak ketiga)", wajib: () => false },
  { key: "sppd", label: "SPPD, laporan perjalanan dinas & bukti BBM", wajib: (b) => b.sppd },
];

export const ROLES = { admin: "Administrator", kepsek: "Kepala Sekolah", bendahara: "Bendahara", operator: "Operator" };
