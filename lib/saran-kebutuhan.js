// Rincian belanja otomatis untuk telaah kebutuhan. Tanpa akses database, dipakai server & client.
import { biaya } from "./tahapan";

const id = (n) => `1.1.12.01.01.0001.${n}`;
/** Barang/jasa di referensi ARKAS. Nama, rekening, satuan, dan harga maksimalnya dibaca dari database. */
const B = {
  snack: id("16269"), makan: id("16270"), narasumber: id("13222"), psikolog: id("13219"), transport: id("16268"), pengawas: id("13231"),
  fotokopi: id("08744"), hvs: id("08793"), sertifikat: id("08764"), banner: id("08526"), manila: id("08728"), spidolWarna: id("08364"),
  stopmap: id("08613"), sticky: id("08155"), blocknote: id("08151"), flashdisk: id("08903"), p3k: id("09715"),
};
export const ID_BARANG_SARAN = Object.values(B);

const naik = Math.ceil;
// g = jumlah guru & tenaga kependidikan, m = jumlah murid per kegiatan. Narasumber dihitung per orang per jam.
const pelatihan = (g) => [[B.narasumber, 3], [B.snack, g], [B.makan, g], [B.fotokopi, g * 20]];
const rapat = (g) => [[B.snack, g], [B.makan, g], [B.fotokopi, g * 10]];
const pembinaan = (g, m) => [[B.narasumber, 2], [B.snack, m], [B.banner, 3]];
const sosialisasi = (g, m) => [[B.snack, m], [B.fotokopi, m * 5], [B.banner, 3]];
const mediaAjar = () => [[B.flashdisk, 3], [B.hvs, 3]];
const karya = (g, m) => [[B.manila, naik(m / 5)], [B.spidolWarna, naik(m / 5)], [B.sticky, naik(m / 5)]];

const PAKET = {
  "02.03.01.": rapat, "02.03.02.": rapat, "02.06.01.": pelatihan, "08.06.01.": pelatihan,
  "03.01.03.": sosialisasi, "03.01.06.": (g, m) => [[B.fotokopi, m * 5], [B.stopmap, m]],
  "03.03.01.": (g) => [[B.snack, g], [B.makan, g], [B.hvs, 3]],
  "03.03.02.": (g, m) => [[B.blocknote, m], [B.manila, naik(m / 5)], [B.spidolWarna, naik(m / 5)]],
  "03.03.04.": karya, "03.03.07.": pembinaan, "03.03.08.": pembinaan, "03.03.10.": pembinaan, "03.03.11.": pembinaan, "03.03.25.": pembinaan,
  "03.03.13.": (g) => [[B.psikolog, 2], [B.snack, g]],
  "03.03.15.": sosialisasi, "03.03.18.": mediaAjar, "03.03.23.": mediaAjar, "03.03.24.": mediaAjar,
  "03.04.01.": (g) => [[B.hvs, 2], [B.stopmap, g]],
  "04.06.01.": (g) => [[B.snack, g * 4], [B.fotokopi, g * 40]],
  "04.06.02.": (g) => [[B.transport, 4], [B.fotokopi, g * 10]],
  "04.06.06.": () => [[B.transport, 4]],
  "05.05.01.": karya,
  "05.05.02.": (g, m) => [[B.narasumber, 2], [B.snack, m], [B.p3k, 2], [B.banner, 6]],
  "06.05.01.": rapat, "06.05.02.": rapat, "06.05.04.": rapat, "07.05.03.": rapat, "07.05.05.": rapat,
  "SMK.J.01": (g, m) => [[B.pengawas, 2], [B.fotokopi, m * 10], [B.sertifikat, m]],
  "SMK.J.02": (g, m) => [[B.transport, 8], [B.fotokopi, m * 20]],
  "SMK.J.04": (g) => [[B.transport, 4], [B.snack, g], [B.fotokopi, g * 10]],
  "SMK.K.01": (g, m) => [[B.transport, 2], [B.fotokopi, m * 4], [B.hvs, 1], [B.banner, 3]],
  "SMK.K.02": (g, m) => [[B.narasumber, 3], [B.snack, m], [B.sertifikat, m], [B.banner, 3]],
};
// Kegiatan 04.06 lainnya semuanya pelatihan guru atau tenaga kependidikan.
const paket = (kode) => (Object.hasOwn(PAKET, kode) ? PAKET[kode] : /^04\.06\./.test(kode) ? pelatihan : null);

/** Kebutuhan yang belum dirinci sama sekali; yang sudah punya rekening atau harga tidak disentuh. */
export const belumDirinci = (r) => !r.barang_id && !r.rekening_kode && !biaya(r);
export const bisaDirinci = (r) => belumDirinci(r) && !!paket(r.kegiatan_kode);

/** Pecah satu kebutuhan menjadi rincian belanja. Baris pertama memakai id lama supaya hubungannya tidak putus. */
export function rinci(r, { barang, guru, murid, idBaru }) {
  const isi = (paket(r.kegiatan_kode)?.(guru, murid) || []).filter(([b, v]) => barang[b] && v > 0);
  if (!isi.length) return [r];
  return isi.map(([b, volume], i) => {
    const x = barang[b], baru = { ...r, barang_id: b, kebutuhan: x.nama, rekening_kode: x.kode_rekening, satuan: x.satuan || "", harga: Number(x.harga_maks || 0), volume };
    if (i) { baru.id = idBaru(); delete baru._k; }
    return baru;
  });
}

/**
 * Rinci semua kebutuhan yang masih kosong. Kode kegiatan ARKAS yang sudah punya rincian dilewati
 * supaya belanja yang sama tidak dianggarkan dua kali.
 */
export function rinciSemua(rows, opsi) {
  const sudah = new Set(rows.filter((r) => r.barang_id || biaya(r)).map((r) => r.kegiatan_kode));
  let dirinci = 0, dobel = 0, manual = 0;
  const hasil = rows.flatMap((r) => {
    if (!belumDirinci(r)) return [r];
    if (!bisaDirinci(r)) { manual++; return [r]; }
    if (sudah.has(r.kegiatan_kode)) { dobel++; return [r]; }
    sudah.add(r.kegiatan_kode);
    dirinci++;
    return rinci(r, opsi);
  });
  return { rows: hasil, dirinci, dobel, manual };
}
