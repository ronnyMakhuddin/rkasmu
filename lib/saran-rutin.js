// Pembagian belanja rutin otomatis sampai pas dengan pagu BOSP Reguler. Tanpa akses database, dipakai server & client.
import { biaya } from "./tahapan";

const id = (n) => `1.1.12.01.01.0001.${n}`;
const BUKU = "1.1.7.04.01.006.005.520501010001", INTERNET = id("14627"), LISTRIK = id("14578");
export const MIN_BUKU = 10; // persen, Permendikdasmen 8/2026 Pasal 42 ayat (2)
export const maksHonor = (status) => (status === "negeri" ? 20 : 40); // Pasal 42 ayat (4)

const REK_HONOR = "5.1.02.02.01.0013";
const SEMESTER = [1, 7];

/**
 * Belanja operasional: [kunci, barang, kegiatan ARKAS, bagian dari dana operasional, bulan, alasan].
 * Bagian yang tidak terpakai di sini menjadi tagihan listrik, sekaligus penyeimbang supaya totalnya pas pagu.
 */
const OPERASIONAL = [
  ["hvs", id("08715"), "06.05.08.", 0.08, SEMESTER, "Kertas untuk pembelajaran dan administrasi"],
  ["tinta", id("08949"), "06.05.08.", 0.08, SEMESTER, "Tinta printer sekolah; sesuaikan tipenya dengan printer yang dipakai"],
  ["spidol", id("08612"), "06.05.08.", 0.04, SEMESTER, "Spidol papan tulis untuk pembelajaran di kelas"],
  ["asesmen", id("08744"), "08.04.06.", 0.16, [6, 12], "Penggandaan soal dan lembar jawaban penilaian sumatif"],
  ["lantai", id("10103"), "06.05.09.", 0.03, SEMESTER, "Kebersihan ruang kelas dan toilet"],
  ["serbaguna", id("09638"), "06.05.09.", 0.03, SEMESTER, "Kebersihan ruang kelas dan toilet"],
  ["pel", id("09412"), "06.05.09.", 0.02, [1], "Penggantian alat kebersihan"],
  ["komputer", id("15170"), "05.08.03.", 0.1, SEMESTER, "Perawatan komputer dan laptop sekolah"],
  ["printer", id("15171"), "05.08.03.", 0.06, SEMESTER, "Perawatan printer sekolah"],
  ["obat", id("11972"), "03.05.02.", 0.003, [1], "Persediaan obat UKS"],
  ["kayuputih", id("12561"), "03.05.02.", 0.01, [1], "Persediaan obat UKS"],
];
export const ID_BARANG_RUTIN = [BUKU, INTERNET, LISTRIK, ...OPERASIONAL.map((x) => x[1])];

export const barisRutin = (r) => !!r.rutin && !r.diubah;
const jumlah = (rows) => rows.reduce((a, r) => a + biaya(r), 0);

/**
 * @param rows kebutuhan yang sudah ada; hasil hitungan sebelumnya diganti, kecuali yang sudah diubah atau masuk RKAS
 * @param pagu pagu BOSP Reguler
 * @param lain nilai RKAS BOSP Reguler yang tidak berasal dari telaah: { total, honor, buku }
 */
export function isiRutin({ rows, pagu, lain, persenHonor, penerima, status, barang, sumberId, sudahMasuk, idBaru }) {
  const tetap = rows.filter((r) => !barisRutin(r) || sudahMasuk(r));
  const milikReg = tetap.filter((r) => !r.sumber_dana_id || r.sumber_dana_id === sumberId);
  const kunciAda = new Set(tetap.map((r) => r.rutin).filter(Boolean));
  // Belanja yang sudah ditulis sekolah sendiri untuk kegiatan yang sama tidak ditambah lagi.
  const kodeSendiri = new Set(tetap.filter((r) => !r.rutin).map((r) => r.kegiatan_kode));
  const baru = [];
  let sisa = pagu - lain.total - jumlah(milikReg);
  const tambah = (kunci, isi) => {
    if (!(isi.volume > 0 && isi.harga > 0)) return;
    const r = { rkt_id: "", spesifikasi: "", dasar: "rutin", prioritas: "sedang", barang_id: "", is_buku: false, sumber_dana_id: sumberId, ...isi, id: idBaru(), rutin: kunci, diubah: false };
    baru.push(r);
    sisa -= biaya(r);
  };
  const dariBarang = (b) => ({ barang_id: b.id, kebutuhan: b.nama, rekening_kode: b.kode_rekening, satuan: b.satuan || "", harga: Number(b.harga_maks || 0) });
  const bisa = (kunci, kode) => !kunciAda.has(kunci) && !kodeSendiri.has(kode);

  const kurangBuku = (pagu * MIN_BUKU) / 100 - lain.buku - jumlah(milikReg.filter((r) => r.is_buku));
  const buku = barang[BUKU];
  if (buku && kurangBuku > 0 && sisa > 0) {
    const volume = Math.min(Math.ceil(kurangBuku / buku.harga_maks), Math.floor(sisa / buku.harga_maks));
    tambah("buku", { ...dariBarang(buku), volume, kegiatan_kode: "05.02.03.", bulan: 2, is_buku: true, prioritas: "tinggi", alasan: "Memenuhi penyediaan buku minimal 10% BOS Reguler" });
  }

  const persen = Math.min(Math.max(Number(persenHonor) || 0, 0), maksHonor(status));
  const ruangHonor = (pagu * persen) / 100 - lain.honor - jumlah(milikReg.filter((r) => /^07\.12\./.test(r.kegiatan_kode)));
  const semHonor = SEMESTER.filter((b) => !kunciAda.has(`honor${b}`));
  // Sepertiga lebih sisa dana dijaga untuk operasional sekolah.
  const orang = Math.max(Math.floor(Number(penerima) || 0), 0);
  const perOrang = orang ? Math.floor(Math.min(ruangHonor, sisa * 0.65) / (semHonor.length * 6 * orang) / 1000) * 1000 : 0;
  for (const b of semHonor) {
    tambah(`honor${b}`, { kebutuhan: `Honor guru bulanan, semester ${b === 1 ? 1 : 2}`, rekening_kode: REK_HONOR, satuan: "Orang/Bulan", volume: 6 * orang, harga: perOrang, kegiatan_kode: "07.12.01.", bulan: b, prioritas: "tinggi",
      alasan: `${orang} guru selama 6 bulan. Syarat penerima: non-ASN, tercatat di Dapodik, memiliki NUPTK, dan belum menerima tunjangan profesi` });
  }

  const net = barang[INTERNET];
  const batasNet = sisa * 0.15;
  if (net) for (const b of SEMESTER) if (bisa(`internet${b}`, "06.07.05.")) {
    tambah(`internet${b}`, { ...dariBarang(net), volume: Math.min(6, Math.floor(batasNet / net.harga_maks)), kegiatan_kode: "06.07.05.", bulan: b, prioritas: "tinggi", alasan: "Langganan internet sekolah 6 bulan" });
  }

  const operasional = Math.max(sisa, 0);
  for (const [nama, kodeBarang, kegiatan_kode, bagian, bulan, alasan] of OPERASIONAL) {
    const b = barang[kodeBarang];
    if (!b || kodeSendiri.has(kegiatan_kode)) continue;
    for (const bl of bulan) if (!kunciAda.has(`${nama}${bl}`)) {
      tambah(`${nama}${bl}`, { ...dariBarang(b), volume: Math.floor((operasional * bagian) / bulan.length / b.harga_maks), kegiatan_kode, bulan: bl, alasan,
        // Di referensi, jasa perawatan hanya bernama alatnya sehingga terbaca seperti pembelian baru.
        ...(nama === "komputer" || nama === "printer" ? { kebutuhan: `Pemeliharaan ${b.nama}` } : {}) });
    }
  }

  const listrik = barang[LISTRIK];
  const semListrik = listrik ? SEMESTER.filter((b) => bisa(`listrik${b}`, "06.07.01.")) : [];
  semListrik.forEach((b, i) => {
    const harga = Math.min(i === semListrik.length - 1 ? sisa : Math.floor(sisa / semListrik.length / 1000) * 1000, listrik.harga_maks);
    tambah(`listrik${b}`, { ...dariBarang(listrik), harga: Math.round(harga), volume: 1, kegiatan_kode: "06.07.01.", bulan: b, prioritas: "tinggi", alasan: "Tagihan listrik 6 bulan; angkanya sisa pagu, cocokkan dengan tagihan sekolah" });
  });
  return { rows: [...tetap, ...baru], baru: baru.length, sisa: Math.round(sisa) };
}
