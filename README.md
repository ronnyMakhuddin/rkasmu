# RKAS SMK Mambaul Ulum

Aplikasi web pengelolaan Dana BOSP/BPOPP dari **perencanaan sampai pelaporan**, disusun dari materi Cabang Dinas Pendidikan Wilayah Kab./Kota Mojokerto (Mei 2026), **Permendikdasmen No. 8 Tahun 2026**, dan referensi **Manajemen Aplikasi RKAS 2027** (kode kegiatan, rekening 5.1/5.2, ±17.000 barang/jasa & barang modal beserta harga maksimal).

Stack: Next.js 16 (App Router, server actions) · Tailwind CSS 4 · Neon Postgres (`@neondatabase/serverless`) · deploy di Vercel.

## Alur & fitur

| Tahap | Menu | Isi |
|---|---|---|
| 1. Perencanaan | Pagu & Sumber Dana | BOSP Reguler/Kinerja/Afirmasi, BPOPP, BOSDA, SiLPA; pagu tahap I & II |
| | Unggah Rapor | Excel unduhan Rapor Pendidikan dibaca dan ditampilkan sebagai pratinjau, lalu disimpan |
| | Hasil Analisis Rapor | Prioritas, rekomendasi, indikator, dan subindikator dari Rapor Pendidikan; yang dipilih langsung masuk RKJM dan RKT. Indikator Kurang yang tidak diberi rekomendasi oleh rapor ditandai |
| | RKJM | Rencana 4 tahun: visi, misi, tujuan, dan program yang dibuat dari indikator Rapor Pendidikan; target per tahun terisi sebagai saran (separuh jarak ke 100 dalam 4 tahun) dan bisa diubah |
| | RKT | Kegiatan tahun berjalan per program RKJM, mengikuti kolom Lembar Kerja RKT Rapor Pendidikan; kegiatan berbiaya diteruskan ke telaah kebutuhan lalu RKAS |
| | Penyusunan RKAS | Pilih kode kegiatan ARKAS, cari barang dari referensi HPS (harga maksimal), rekening otomatis; validasi Pasal 42 (buku ≥10%, pemeliharaan ≤20%, honor ≤40% swasta/20% negeri), RKAS seimbang; alur Draf → Diajukan → Disahkan → Revisi |
| | Tahapan Penyusunan | Enam tahap sebelum RKAS disusun: tinjauan Rapor Pendidikan (unggah Excel unduhannya, terisi otomatis), evaluasi BOSP tahun berjalan, telaah kebutuhan, rapat, foto, notulen & daftar hadir. Tercentang otomatis bila data dan bukti lengkap; kebutuhan hasil telaah dimasukkan ke RKAS menurut prioritas dan sisa pagu |
| | Import RKAS | Unduh template Excel (dropdown kegiatan, rekening, sumber dana), unggah, periksa per baris, lalu simpan sekaligus |
| | Anggaran Kas | Matriks komponen × bulan, tahap I/II |
| 2. Penatausahaan | Buku Kas Umum | Penerimaan, belanja, tarik/setor tunai, bunga/biaya bank; nomor BKU berurutan otomatis; tolak penarikan bila kas tunai > Rp5 juta; belanja tak boleh melebihi sisa anggaran |
| | Buku Pajak | PPN, PPh 21/22/23/4(2) dipungut otomatis di BKU, penyetoran dengan NTPN |
| | Rekonsiliasi Bank | Saldo BKU vs rekening koran per bulan |
| | Kas Opname | Hitung pecahan uang, Berita Acara Pemeriksaan Kas |
| 3. Pertanggungjawaban | Kelengkapan SPJ | Checklist dokumen wajib per transaksi (kwitansi, nota, bukti transfer, pajak, BAST, foto, label aset, SK, daftar hadir, KTP/NPWP, SPPD) + verifikasi Kepala Sekolah |
| | Aset & BAST | Aset otomatis dari belanja modal, nomor BAST, kode label, status label/foto, kondisi |
| 4. Pelaporan | Laporan | RKAS, Anggaran Kas, BKU + penutupan kas, Buku Pembantu Bank/Tunai/Pajak, Rekonsiliasi, Realisasi Tahap I/II/Tahunan (penerimaan, per komponen, sisa dana, hasil pengadaan, SPTJM), Rekap SPJ, Buku Inventaris, Label Aset |
| | Template Nota | Kwitansi, Nota, BAST, Daftar Hadir, Daftar Honor, Undangan & Notulen (kosong & terisi otomatis dari BKU) |

Peran: **admin**, **kepsek** (mengesahkan RKAS, verifikasi SPJ), **bendahara**, **operator**.

## Deploy (Vercel + Neon)

1. Import repo ini di Vercel (Framework: Next.js, tanpa pengaturan build tambahan).
2. Environment Variables:
   - `DATABASE_URL` — connection string Neon ke database **`rkasmu`** (di Neon Console → Connect → pilih database `rkasmu`). Jika memakai integrasi Neon–Vercel, ubah nama database di akhir URL dari `/neondb` menjadi `/rkasmu`.
   - `AUTH_SECRET` — string acak panjang.
3. Deploy, lalu buka `https://<domain>/setup` → isi nama sekolah, kepala sekolah, bendahara, tahun anggaran, dan akun admin. Proses ini membuat tabel dan memuat referensi ARKAS (10–30 detik).

## Pengembangan lokal

```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL (Neon atau postgres://localhost)
npm run dev
```
`DATABASE_URL` ke `localhost` otomatis memakai driver `pg`; selain itu memakai driver HTTP Neon.

## Data referensi
`data/ref-kegiatan.json`, `data/ref-rekening.json`, `data/ref-barang.json.gz` dikonversi dari file Excel Manajemen Aplikasi RKAS 2027. Kegiatan khusus SMK (komponen j & k) ditambahkan di `lib/constants.js`. Muat ulang lewat Pengaturan → Referensi ARKAS.

Catatan: aplikasi ini alat bantu internal sekolah. Laporan resmi tetap disampaikan melalui aplikasi Kementerian (ARKAS/BOSP) sesuai Pasal 56 & 62.
