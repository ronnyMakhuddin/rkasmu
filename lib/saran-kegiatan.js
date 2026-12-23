// Isian otomatis kegiatan RKT. Tanpa akses database, dipakai di client.
import { kondisi } from "./rencana";

const MAKS_BARU = 3;

/**
 * Saran untuk indikator yang tidak diberi rekomendasi oleh Rapor Pendidikan. Disusun aplikasi, bukan kutipan rapor.
 * [subindikator, kegiatan, penjelasan, kode ARKAS ("" = tanpa biaya), bulan mulai, bulan selesai]
 */
const SARAN = {
  "A.5": [
    ["", "Penelusuran tamatan dan penguatan Bursa Kerja Khusus (BKK) untuk memetakan pekerjaan dan pendapatan lulusan", "Tim BKK mendata pekerjaan, upah, dan kesesuaian bidang lulusan, lalu memakai hasilnya untuk memilih mitra kerja dan memperbaiki pembekalan murid kelas akhir.", "SMK.K.01", 1, 12],
    ["", "Kerja sama perekrutan lulusan dengan dunia usaha dan dunia industri", "Sekolah menyusun atau memperbarui perjanjian kerja sama yang memuat perekrutan lulusan dan standar kompetensi yang dibutuhkan mitra.", "SMK.J.04", 2, 10],
    ["", "Bimbingan karier dan kewirausahaan bagi murid kelas akhir", "Murid dibekali cara melamar kerja, memahami hak dan upah pekerja, serta menyusun rencana usaha sederhana.", "SMK.K.02", 1, 5],
  ],
  "A.6": [
    ["", "Uji kompetensi atau sertifikasi keahlian bagi murid kelas akhir", "Sekolah menyiapkan murid melalui latihan sesuai skema uji, lalu melaksanakan uji kompetensi bersama penguji dari dunia kerja atau lembaga sertifikasi.", "SMK.J.01", 1, 5],
    ["", "Praktik Kerja Lapangan (PKL) yang sesuai dengan kompetensi keahlian", "Sekolah dan mitra menyepakati kompetensi yang dilatih, menunjuk pembimbing, memantau pelaksanaan, dan menilai hasil belajar murid di tempat kerja.", "SMK.J.02", 7, 12],
    ["", "Pemenuhan bahan praktik kompetensi keahlian", "Guru produktif mendata kebutuhan bahan praktik per kompetensi agar jam praktik murid terlaksana sesuai rencana.", "SMK.J.03", 1, 10],
  ],
  "C.3": [
    ["", "Pelatihan peningkatan kompetensi guru sesuai kebutuhan mata pelajaran", "Sekolah memetakan kebutuhan pelatihan tiap guru, mengikutsertakan guru dalam pelatihan, lalu mencatat sertifikat dan tindak lanjutnya di kelas.", "04.06.05.", 2, 11],
    ["", "Pelatihan kompetensi tenaga kependidikan", "Sekolah memetakan kebutuhan pelatihan tenaga administrasi, laboratorium, dan perpustakaan, lalu mencatat keikutsertaan dan sertifikatnya.", "04.06.07.", 2, 11],
    ["", "Berbagi hasil pelatihan melalui komunitas belajar di sekolah", "Guru yang selesai mengikuti pelatihan membagikan materi dan contoh penerapannya kepada rekan secara terjadwal.", "04.06.01.", 3, 11],
  ],
  "D.2": [
    ["D.2.2", "Refleksi praktik mengajar secara berkala", "Guru meninjau hasil belajar dan umpan balik murid, lalu menuliskan perbaikan untuk pembelajaran berikutnya.", "04.06.24.", 2, 11],
    ["D.2.1", "Kegiatan komunitas belajar guru di sekolah", "Guru bertemu secara terjadwal untuk membahas perangkat ajar, hasil belajar murid, dan contoh praktik mengajar.", "04.06.01.", 2, 11],
  ],
  "D.3": [
    ["D.3.3", "Supervisi pembelajaran yang disertai umpan balik kepada guru", "Kepala sekolah menyusun jadwal supervisi, mengamati pembelajaran, dan membahas hasilnya bersama guru.", "03.04.01.", 2, 11],
    ["", "Peningkatan kompetensi kepala sekolah dalam memimpin pembelajaran", "Kepala sekolah mengikuti pelatihan atau kelompok kerja kepala sekolah dan menerapkan hasilnya dalam program sekolah.", "04.06.06.", 2, 11],
  ],
  "D.6": [
    ["D.6.1", "Pelatihan guru dan tenaga kependidikan tentang kesetaraan gender", "Warga sekolah mempelajari kesetaraan hak, kewajiban, dan kesempatan antara laki-laki dan perempuan, lalu meninjau aturan sekolah yang belum setara.", "04.06.46.", 2, 6],
    ["D.6.2", "Pembinaan murid untuk peran yang setara dalam organisasi dan kegiatan sekolah", "Pembina memberi kesempatan yang sama bagi murid laki-laki dan perempuan untuk memimpin, berpendapat, dan mengikuti kegiatan.", "03.03.08.", 7, 11],
  ],
  "D.10": [
    ["", "Pelatihan guru tentang sikap inklusif dan layanan bagi murid berkebutuhan khusus", "Guru mempelajari cara mengenali kebutuhan belajar murid dan menyesuaikan pembelajaran bagi murid berkebutuhan khusus.", "04.06.49.", 2, 8],
    ["", "Identifikasi murid berkebutuhan khusus pada awal tahun ajaran", "Sekolah mendata kebutuhan belajar murid baru dan menyampaikan hasilnya kepada wali kelas sebagai dasar layanan.", "03.01.06.", 6, 8],
  ],
  "D.18": [
    ["D.18.1", "Simulasi dan sosialisasi kesiapsiagaan bencana bagi warga sekolah", "Sekolah mengenalkan risiko bencana setempat, jalur evakuasi, dan titik kumpul, lalu melaksanakan simulasi dan mencatat perbaikannya.", "05.05.02.", 3, 10],
    ["D.18.2", "Penyusunan prosedur penanggulangan bencana dan keberlanjutan pembelajaran", "Sekolah membentuk tim siaga, menetapkan pembagian tugas, dan menyusun rencana pembelajaran saat terjadi bencana.", "", 2, 4],
    ["D.18.6", "Pembelajaran berbasis projek tentang perubahan iklim", "Guru memasukkan topik perubahan iklim ke projek murid, misalnya pengelolaan sampah, penghematan energi, atau penghijauan.", "03.03.04.", 7, 11],
  ],
  "E.1": [
    ["E.1.1", "Pertemuan berkala dan pelibatan orang tua dalam program sekolah", "Sekolah mengundang orang tua membahas perkembangan belajar murid dan menampung masukan untuk program sekolah.", "03.03.15.", 1, 12],
    ["E.1.2", "Pelibatan murid dalam perencanaan dan evaluasi program sekolah", "Pengurus OSIS dan perwakilan kelas menyampaikan masukan secara terjadwal, lalu sekolah menyampaikan tindak lanjutnya.", "03.03.08.", 2, 11],
  ],
  "E.2": [
    ["E.2.1", "Peningkatan mutu guru dan tenaga kependidikan melalui pelatihan yang dianggarkan di RKAS", "Sekolah menetapkan kebutuhan pelatihan prioritas dan mengalokasikan anggarannya sejak penyusunan RKAS.", "04.06.05.", 2, 11],
    ["E.2.2", "Penyediaan dan pengembangan media atau konten pembelajaran", "Guru mengusulkan kebutuhan media dan konten pembelajaran, lalu sekolah memilih sesuai prioritas peningkatan mutu.", "03.03.24.", 2, 10],
  ],
  "E.3": [
    ["E.3.1", "Pembelanjaan dana BOSP secara daring melalui SIPLah", "Tim BOSP menyusun daftar belanja yang tersedia di SIPLah dan mendahulukan pembelian daring sesuai ketentuan.", "", 1, 12],
    ["", "Pemantauan penggunaan aplikasi anggaran sekolah", "Tim BOSP mencocokkan rencana, realisasi, dan bukti belanja di aplikasi setiap bulan.", "", 1, 12],
  ],
  "E.5": [
    ["", "Penyusunan dan sosialisasi kebijakan sekolah yang aman dan inklusif", "Sekolah meninjau tata tertib serta kebijakan pencegahan kekerasan bersama warga sekolah, lalu menyosialisasikannya.", "05.05.02.", 6, 9],
    ["", "Program pencegahan dan penanganan kekerasan di sekolah", "Tim pencegahan dan penanganan kekerasan menyusun alur pelaporan, menyosialisasikannya, dan menindaklanjuti laporan.", "03.03.10.", 2, 11],
  ],
  "E.7": [
    ["", "Pemeliharaan peralatan sekolah dan peralatan praktik", "Sekolah mendata kondisi peralatan, menetapkan prioritas pemeliharaan, dan mencatat hasilnya.", "05.08.03.", 2, 11],
    ["", "Pemeliharaan ringan ruang belajar dan fasilitas sekolah", "Sekolah mendata kerusakan ringan dan memperbaikinya sesuai ketentuan BOSP dan batas biaya yang berlaku.", "05.08.01.", 5, 8],
  ],
};

const rapi = (s) => String(s || "").trim();

/** Akar masalah dari rapor bila ada; selain itu hanya menyebut capaiannya, tanpa mengarang sebab. */
function akarMasalah(p, sub) {
  const dariRapor = sub && rapi(p.akar).split("; ").find((x) => x.startsWith(`${sub} `));
  return dariRapor || (kondisi(p) ? `Capaian ${p.indikator}: ${kondisi(p)}` : "");
}

/** Kegiatan dari satu rekomendasi rapor: kode ARKAS pertama yang tersedia dan sepanjang tahun anggaran. */
export const dariRekomendasi = (u, p, kodeAda) => ({
  rekom_id: u.id, akar: u.akar, kegiatan: u.benahi, penjelasan: u.implementasi, biaya: u.arkas.length > 0,
  kegiatan_kode: u.arkas.find((k) => kodeAda.has(k)) || "", pj: p.pj || "", mulai: 1, selesai: 12,
});

function saranUntuk(p, rekomendasi, kodeAda) {
  const rapor = rekomendasi.filter((u) => u.kode === p.kode).sort((a, b) => !!b.prioritas - !!a.prioritas);
  if (rapor.length) return rapor.map((u) => dariRekomendasi(u, p, kodeAda));
  return (Object.hasOwn(SARAN, p.kode) ? SARAN[p.kode] : []).map(([sub, kegiatan, penjelasan, kode, mulai, selesai]) => ({
    rekom_id: "", akar: akarMasalah(p, sub), kegiatan, penjelasan, biaya: !!kode, kegiatan_kode: kodeAda.has(kode) ? kode : "", pj: p.pj || "", mulai, selesai,
  }));
}

/**
 * Isi kegiatan RKT untuk program yang diberikan. Program yang belum punya kegiatan mendapat paling banyak tiga saran,
 * baris kosong diisi saran yang belum dipakai, dan kegiatan yang sudah ada hanya dilengkapi bagian kosongnya.
 */
export function isiOtomatis({ rows, program, rekomendasi, kodeAda, buat }) {
  const hasil = [...rows];
  let baru = 0, lengkap = 0;
  for (const p of program) {
    if (!p.id) continue;
    const milik = hasil.filter((r) => r.program_id === p.id);
    const saran = saranUntuk(p, rekomendasi, kodeAda);
    const terisi = milik.filter((r) => rapi(r.kegiatan)), kosong = milik.filter((r) => !rapi(r.kegiatan));
    for (const r of terisi) {
      const isi = {};
      const cocok = saran.find((s) => (r.rekom_id ? s.rekom_id === r.rekom_id : s.kegiatan === rapi(r.kegiatan)));
      if (!r.pj && p.pj) isi.pj = p.pj;
      if (!r.mulai && !r.selesai) { isi.mulai = cocok?.mulai || 1; isi.selesai = cocok?.selesai || 12; }
      if (r.biaya && !r.kegiatan_kode && cocok?.kegiatan_kode) isi.kegiatan_kode = cocok.kegiatan_kode;
      if (Object.keys(isi).length) { hasil[hasil.indexOf(r)] = { ...r, ...isi }; lengkap++; }
    }
    const sisa = saran.filter((s) => !terisi.some((r) => (s.rekom_id ? r.rekom_id === s.rekom_id : rapi(r.kegiatan) === s.kegiatan)));
    sisa.slice(0, terisi.length ? kosong.length : Math.max(MAKS_BARU, kosong.length)).forEach((s, i) => {
      const k = kosong[i];
      baru++;
      if (!k) { hasil.push(buat(p.id, s)); return; }
      // Yang sudah telanjur dipilih pada baris kosong tidak ditimpa.
      const dipilih = Object.fromEntries(["akar", "penjelasan", "pj", "mulai", "selesai", "kegiatan_kode"].filter((x) => k[x]).map((x) => [x, k[x]]));
      const isi = { ...k, ...s, ...dipilih, biaya: s.biaya || !!k.kegiatan_kode };
      if (isi.mulai > isi.selesai) isi[k.selesai ? "mulai" : "selesai"] = k.selesai || k.mulai;
      hasil[hasil.indexOf(k)] = isi;
    });
  }
  return { rows: hasil, baru, lengkap };
}
