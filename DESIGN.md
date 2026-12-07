# Design System Blueprint — RKAS SMK Mambaul Ulum

Tidak ada gambar referensi; gaya diturunkan dari identitas sekolah Islam (hijau & emas) dan kebutuhan aplikasi keuangan.

1. **Gaya**: Clean Corporate dashboard, padat data, tenang dan formal. Target: bendahara & kepala sekolah, desktop-first, tetap nyaman di ponsel.
2. **Warna**
   - Latar `#F8FAFC` (`bg-slate-50`), kartu `#FFFFFF`, garis `#E2E8F0` (`border-slate-200`)
   - Brand `#047857` (`brand-700`), hover `#065F46` (`brand-800`), sidebar `#065F46`, aksen emas `#FBBF24` (`gold-400`)
   - Teks judul `#0F172A`, isi `#334155`, redup `#64748B`
   - Status: sukses `#059669`, peringatan `#D97706` (amber), bahaya `#DC2626`
3. **Tipografi**: Plus Jakarta Sans 400–800. H1 24px/700 tracking-tight, judul kartu 14px/700, isi 14px, label 12px/600, tabel 14px dengan header 12px uppercase. Angka `tabular-nums`, rata kanan. Dokumen cetak: Times New Roman 12px.
4. **Layout**: sidebar kiri 256px (hijau tua) dikelompokkan per tahap 1–4; mobile memakai top bar + drawer. Konten `max-w-7xl`, padding 16–32px, grid gap 16px; kartu statistik 4 kolom → 1 kolom di ponsel.
5. **Komponen**: kartu `rounded-xl border shadow-sm`; tombol `rounded-lg` (primary hijau, outline, ghost, sm); input `rounded-lg` fokus ring hijau; badge `rounded-full` 11px; progress bar 8px; alert berwarna lembut dengan border.
6. **Interaksi & ikon**: Lucide Icons; transisi warna pada hover, `active:scale-[.98]` pada tombol; pencarian barang ber-debounce 300ms dengan dropdown hasil.
7. **Halaman cetak**: lembar A4 (portrait/landscape/half) dengan kop sekolah garis ganda, tabel bergaris hitam, blok tanda tangan, cap “LUNAS” merah pada kwitansi/nota; tombol Cetak/Simpan PDF disembunyikan saat print.
