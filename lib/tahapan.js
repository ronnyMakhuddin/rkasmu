// Aturan pemenuhan tahapan penyusunan RKAS. Tanpa akses database, dipakai server & client.
import { TAHAP_PENYUSUNAN } from "./aturan";

export const CAPAIAN = { baik: "Baik", sedang: "Sedang", kurang: "Kurang", nihil: "Tidak tersedia" };
export const perluBenahi = (r) => r.capaian === "sedang" || r.capaian === "kurang";
export const PRIORITAS = { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" };
export const DASAR = { rkt: "Rencana Kerja Tahunan (RKT)", rapor: "Rapor Pendidikan", evaluasi: "Evaluasi BOSP tahun berjalan", rutin: "Kebutuhan rutin sekolah", usulan: "Usulan warga sekolah" };
export const UNSUR = { kepsek: "Kepala Sekolah", bosp: "Tim BOSP", komite: "Komite Sekolah", warga: "Warga Sekolah" };
export const JENIS_BERKAS = {
  foto: "Foto rapat", notulen: "Notulen bertanda tangan", daftar_hadir: "Daftar hadir bertanda tangan",
  gabungan: "Notulen & daftar hadir (satu berkas)", rapor: "Unduhan Rapor Pendidikan",
};

/** Daftar awal; nama dan jumlah indikator bisa diubah sesuai Rapor Pendidikan sekolah. */
export const INDIKATOR_AWAL = [
  "Kemampuan literasi", "Kemampuan numerasi", "Karakter", "Penyerapan lulusan SMK",
  "Kualitas pembelajaran", "Iklim keamanan sekolah", "Iklim kebinekaan",
];

const URUT = Object.keys(PRIORITAS);
export const urutPrioritas = (rows) => [...rows].sort((a, b) => URUT.indexOf(a.prioritas) - URUT.indexOf(b.prioritas));
export const biaya = (r) => Math.round(Number(r.volume || 0) * Number(r.harga || 0));
export const totalBiaya = (rows) => rows.reduce((a, r) => a + biaya(r), 0);

/** Tanggal hari ini menurut WIB (server Vercel memakai UTC). */
export const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

/**
 * Status tiap tahap dihitung dari isinya, bukan dicentang manual.
 * @param py isi tahun_anggaran.penyusunan
 * @param berkas daftar { jenis } yang tersimpan
 */
export function statusTahapan(py = {}, berkas = [], hari = hariIni()) {
  const ada = (...j) => berkas.some((b) => j.includes(b.jenis));
  const kurang = Object.fromEntries(TAHAP_PENYUSUNAN.map((x) => [x.key, []]));
  const perlu = (key, ok, pesan) => { if (!ok) kurang[key].push(pesan); };
  const tanggal = (key, v, nama) => {
    perlu(key, v, `Tanggal ${nama} belum diisi`);
    if (v && v > hari) kurang[key].push(`Tanggal ${nama} belum tiba`);
  };

  const rapor = py.rapor_data || {}, ind = rapor.rows || [];
  tanggal("rapor", rapor.tanggal, "tinjauan");
  perlu("rapor", ind.length, "Belum ada indikator yang ditinjau");
  const tanpaCapaian = ind.filter((r) => !r.capaian).length;
  perlu("rapor", !tanpaCapaian, `${tanpaCapaian} indikator belum diberi capaian`);
  // Sekolah memilih prioritas, jadi tidak semua indikator Sedang/Kurang harus dibenahi tahun ini.
  const lemah = ind.filter(perluBenahi);
  perlu("rapor", !lemah.length || lemah.some((r) => r.benahi), "Belum ada rencana benahi untuk indikator Sedang/Kurang");

  const ev = py.evaluasi_data || {};
  tanggal("evaluasi", ev.tanggal, "evaluasi");
  perlu("evaluasi", (ev.rows || []).some((r) => r.anggaran > 0 || r.realisasi > 0), "Anggaran dan realisasi belum diisi");
  perlu("evaluasi", ev.kesimpulan, "Kesimpulan evaluasi belum diisi");

  const tl = py.telaah_data || {}, keb = tl.rows || [];
  tanggal("telaah", tl.tanggal, "telaah");
  perlu("telaah", keb.length, "Belum ada kebutuhan yang dicatat");
  const tanpaBiaya = keb.filter((r) => !biaya(r)).length;
  perlu("telaah", !tanpaBiaya, `${tanpaBiaya} kebutuhan belum punya volume atau perkiraan harga`);

  const hadirin = py.hadirin || [];
  tanggal("rapat", py.tanggal_rapat, "rapat");
  perlu("rapat", py.tempat_rapat, "Tempat rapat belum diisi");
  const tanpaUnsur = Object.keys(UNSUR).filter((u) => !hadirin.some((h) => h.unsur === u));
  perlu("rapat", !tanpaUnsur.length, `Belum ada peserta dari unsur ${tanpaUnsur.map((u) => UNSUR[u]).join(", ")}`);

  perlu("foto", ada("foto"), "Belum ada foto rapat yang diunggah");

  perlu("notulen", py.hasil, "Hasil kesepakatan rapat belum diisi");
  perlu("notulen", ada("notulen", "gabungan"), "Notulen bertanda tangan belum diunggah");
  perlu("notulen", ada("daftar_hadir", "gabungan"), "Daftar hadir bertanda tangan belum diunggah");

  return TAHAP_PENYUSUNAN.map((x) => ({ ...x, kurang: kurang[x.key], ok: kurang[x.key].length === 0 }));
}

/** Tahap 1–3 semestinya mendahului rapat; kejanggalan tanggal mudah dipertanyakan auditor. */
export function tanggalJanggal(py = {}) {
  if (!py.tanggal_rapat) return [];
  return [["rapor_data", "Tinjauan Rapor Pendidikan"], ["evaluasi_data", "Evaluasi BOSP"], ["telaah_data", "Telaah kebutuhan"]]
    .filter(([k]) => py[k]?.tanggal > py.tanggal_rapat).map(([, nama]) => nama);
}
