-- Skema database Aplikasi RKAS SMK Mambaul Ulum (PostgreSQL / Neon)
-- Aman dijalankan berulang (idempotent).

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'bendahara', -- admin | kepsek | bendahara | operator
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sekolah (
  id INT PRIMARY KEY DEFAULT 1,
  nama TEXT DEFAULT 'SMK Mambaul Ulum',
  npsn TEXT, nss TEXT, npwp TEXT,
  status TEXT DEFAULT 'swasta',
  yayasan TEXT,
  alamat TEXT, desa TEXT, kecamatan TEXT, kabupaten TEXT, provinsi TEXT DEFAULT 'Jawa Timur', kode_pos TEXT,
  telepon TEXT, email TEXT,
  kepsek_nama TEXT, kepsek_nip TEXT,
  bendahara_nama TEXT, bendahara_nip TEXT,
  komite_nama TEXT,
  pengurus_barang_nama TEXT, pengurus_barang_nip TEXT,
  bank_nama TEXT, bank_rekening TEXT, bank_atas_nama TEXT,
  kota_ttd TEXT,
  batas_kas_tunai NUMERIC DEFAULT 5000000,
  ppn_persen NUMERIC DEFAULT 11,
  logo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT sekolah_single CHECK (id = 1)
);

CREATE TABLE IF NOT EXISTS tahun_anggaran (
  id SERIAL PRIMARY KEY,
  tahun INT UNIQUE NOT NULL,
  aktif BOOLEAN DEFAULT false,
  status_rkas TEXT DEFAULT 'draft', -- draft | diajukan | disahkan
  versi INT DEFAULT 1,
  tanggal_pengesahan DATE,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ref_kegiatan (
  kode TEXT PRIMARY KEY,
  program TEXT, sub_program TEXT, uraian TEXT,
  komponen TEXT -- huruf komponen Pasal 42 ayat (1)
);

CREATE TABLE IF NOT EXISTS ref_rekening (
  kode TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  ppn BOOLEAN DEFAULT false,
  pph4 BOOLEAN DEFAULT false,
  blok TEXT,       -- BHP | BBJ | BJJ | BMM | BMA
  sppd BOOLEAN DEFAULT false,
  jenis TEXT       -- 5.1 operasi | 5.2 modal
);

CREATE TABLE IF NOT EXISTS ref_barang (
  id TEXT PRIMARY KEY,
  kode_rekening TEXT,
  nama TEXT NOT NULL,
  satuan TEXT,
  harga_maks NUMERIC DEFAULT 0,
  blok TEXT
);
CREATE INDEX IF NOT EXISTS ref_barang_rek_idx ON ref_barang(kode_rekening);
CREATE INDEX IF NOT EXISTS ref_barang_nama_idx ON ref_barang(lower(nama) text_pattern_ops);

CREATE TABLE IF NOT EXISTS sumber_dana (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  kode TEXT NOT NULL,   -- BOSP_REG | BOS_KIN | BOS_AFI | BPOPP | BOSDA | SILPA | LAIN
  nama TEXT NOT NULL,
  pagu NUMERIC DEFAULT 0,
  pagu_tahap1 NUMERIC DEFAULT 0,
  pagu_tahap2 NUMERIC DEFAULT 0,
  keterangan TEXT
);

CREATE TABLE IF NOT EXISTS rkas_item (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  sumber_dana_id INT REFERENCES sumber_dana(id) ON DELETE SET NULL,
  kegiatan_kode TEXT,
  kegiatan_uraian TEXT,
  komponen TEXT,
  rekening_kode TEXT,
  barang_id TEXT,
  uraian TEXT NOT NULL,
  spesifikasi TEXT,
  satuan TEXT,
  volume NUMERIC DEFAULT 1,
  harga_satuan NUMERIC DEFAULT 0,
  harga_maks NUMERIC DEFAULT 0,
  jumlah NUMERIC GENERATED ALWAYS AS (volume * harga_satuan) STORED,
  tahap INT DEFAULT 1,
  bulan INT DEFAULT 1,
  is_buku BOOLEAN DEFAULT false,
  keterangan TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rkas_item_tahun_idx ON rkas_item(tahun_id);

CREATE TABLE IF NOT EXISTS bku (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  parent_id INT REFERENCES bku(id) ON DELETE CASCADE,
  no_urut INT,
  tanggal DATE NOT NULL,
  no_bukti TEXT,
  jenis TEXT NOT NULL, -- penerimaan | pengeluaran | tarik_tunai | setor_tunai | pajak_pungut | pajak_setor | bunga | biaya_bank
  media TEXT NOT NULL DEFAULT 'bank', -- bank | tunai
  uraian TEXT NOT NULL,
  nominal NUMERIC NOT NULL DEFAULT 0,
  sumber_dana_id INT REFERENCES sumber_dana(id) ON DELETE SET NULL,
  rkas_item_id INT REFERENCES rkas_item(id) ON DELETE SET NULL,
  kegiatan_kode TEXT,
  rekening_kode TEXT,
  jenis_pajak TEXT,  -- PPN | PPh21 | PPh22 | PPh23 | PPh4(2) (untuk baris pajak)
  ntpn TEXT,
  penerima TEXT,
  penerima_alamat TEXT,
  penerima_npwp TEXT,
  penerima_rekening TEXT,
  ppn NUMERIC DEFAULT 0,
  pph21 NUMERIC DEFAULT 0,
  pph22 NUMERIC DEFAULT 0,
  pph23 NUMERIC DEFAULT 0,
  pph4 NUMERIC DEFAULT 0,
  spj JSONB DEFAULT '{}'::jsonb,
  catatan TEXT,
  created_by INT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bku_tahun_idx ON bku(tahun_id, tanggal, no_urut);

CREATE TABLE IF NOT EXISTS bku_rincian (
  id SERIAL PRIMARY KEY,
  bku_id INT REFERENCES bku(id) ON DELETE CASCADE,
  uraian TEXT NOT NULL,
  volume NUMERIC DEFAULT 1,
  satuan TEXT,
  harga_satuan NUMERIC DEFAULT 0,
  jumlah NUMERIC GENERATED ALWAYS AS (volume * harga_satuan) STORED
);

CREATE TABLE IF NOT EXISTS aset (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE SET NULL,
  bku_id INT REFERENCES bku(id) ON DELETE SET NULL,
  kode_rekening TEXT,
  nama TEXT NOT NULL,
  merk_tipe TEXT,
  spesifikasi TEXT,
  jumlah NUMERIC DEFAULT 1,
  satuan TEXT,
  harga_satuan NUMERIC DEFAULT 0,
  nilai NUMERIC GENERATED ALWAYS AS (jumlah * harga_satuan) STORED,
  tanggal_perolehan DATE,
  no_bast TEXT,
  tanggal_bast DATE,
  label_kode TEXT,
  lokasi TEXT,
  kondisi TEXT DEFAULT 'Baik',
  sudah_label BOOLEAN DEFAULT false,
  sudah_foto BOOLEAN DEFAULT false,
  keterangan TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rekonsiliasi (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  bulan INT NOT NULL,
  saldo_rekening_koran NUMERIC DEFAULT 0,
  catatan TEXT,
  UNIQUE (tahun_id, bulan)
);

CREATE TABLE IF NOT EXISTS kas_opname (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  tanggal DATE NOT NULL,
  pecahan JSONB DEFAULT '{}'::jsonb,
  saldo_fisik NUMERIC DEFAULT 0,
  saldo_buku NUMERIC DEFAULT 0,
  saldo_bank NUMERIC DEFAULT 0,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO sekolah (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE bku ADD COLUMN IF NOT EXISTS setor_id INT;

-- v2: KAK perbaikan bangunan ringan, tahapan penyusunan RKAS
ALTER TABLE sekolah ADD COLUMN IF NOT EXISTS batas_perbaikan NUMERIC DEFAULT 17400000;
ALTER TABLE tahun_anggaran ADD COLUMN IF NOT EXISTS penyusunan JSONB DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS kak_perbaikan (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  judul TEXT NOT NULL,
  lokasi TEXT,
  kategori TEXT DEFAULT 'ringan',
  kegiatan_kode TEXT,
  latar_belakang TEXT,
  maksud TEXT,
  tujuan TEXT,
  spesifikasi TEXT,
  metode TEXT,
  volume_pekerjaan TEXT,
  jadwal TEXT,
  bulan INT DEFAULT 7,
  tahap INT DEFAULT 2,
  sumber_dana_id INT REFERENCES sumber_dana(id) ON DELETE SET NULL,
  rekening_alat TEXT,
  rincian JSONB DEFAULT '[]'::jsonb,
  foto_lokasi TEXT,
  foto_dapodik TEXT,
  tanggal DATE,
  status TEXT DEFAULT 'draft', -- draft | ditandatangani | diserahkan
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE rkas_item ADD COLUMN IF NOT EXISTS kak_id INT REFERENCES kak_perbaikan(id) ON DELETE SET NULL;

-- v3: bukti tahapan penyusunan (foto rapat, notulen, daftar hadir) & rincian RKAS dari telaah kebutuhan
CREATE TABLE IF NOT EXISTS penyusunan_berkas (
  id SERIAL PRIMARY KEY,
  tahun_id INT REFERENCES tahun_anggaran(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL, -- foto | notulen | daftar_hadir | gabungan | rapor
  nama TEXT,
  keterangan TEXT,
  mime TEXT NOT NULL,
  ukuran INT DEFAULT 0,
  data TEXT NOT NULL, -- base64
  created_by INT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS penyusunan_berkas_tahun_idx ON penyusunan_berkas(tahun_id, jenis);

ALTER TABLE rkas_item ADD COLUMN IF NOT EXISTS kebutuhan_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS rkas_item_kebutuhan_idx ON rkas_item(tahun_id, kebutuhan_id) WHERE kebutuhan_id IS NOT NULL;

-- v4: RKJM (4 tahun) dan RKT per tahun anggaran
CREATE TABLE IF NOT EXISTS rkjm (
  id SERIAL PRIMARY KEY,
  tahun_awal INT UNIQUE NOT NULL,
  visi TEXT, misi TEXT, tujuan TEXT,
  tanggal DATE,
  tahun_rapor TEXT,
  program JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE tahun_anggaran ADD COLUMN IF NOT EXISTS rkt JSONB DEFAULT '{}'::jsonb;

-- v5: skor rapor beberapa tahun untuk melihat tren; berlaku lintas tahun anggaran
CREATE TABLE IF NOT EXISTS rapor_riwayat (
  tahun INT PRIMARY KEY, -- tahun rapor
  nama TEXT,
  rows JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- v6: nama guru untuk pilihan penanggung jawab, satu per baris
ALTER TABLE sekolah ADD COLUMN IF NOT EXISTS daftar_guru TEXT;

CREATE TABLE IF NOT EXISTS schema_meta (id INT PRIMARY KEY DEFAULT 1, versi INT NOT NULL);
INSERT INTO schema_meta (id, versi) VALUES (1, 6) ON CONFLICT (id) DO UPDATE SET versi = GREATEST(schema_meta.versi, 6);
