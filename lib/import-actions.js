"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "./auth";
import { getTahunAktif } from "./tahun";
import { bacaWorkbook, periksaBaris, simpanBaris } from "./import-rkas";

const MAKS_FILE = 4 * 1024 * 1024; // batas body request Vercel ±4,5 MB

async function proses(fd) {
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  if (t.status_rkas !== "draft") return { gagal: "RKAS sedang diajukan/disahkan dan terkunci. Buat revisi untuk mengubah." };
  const f = fd.get("file");
  if (!f || typeof f === "string" || !f.size) return { gagal: "Pilih file Excel terlebih dahulu." };
  if (!/\.xlsx$/i.test(f.name)) return { gagal: "File harus berformat .xlsx. Buka di Excel, lalu Simpan Sebagai → Excel Workbook (.xlsx)." };
  if (f.size > MAKS_FILE) return { gagal: "Ukuran file maksimal 4 MB." };
  let rows;
  try { rows = await bacaWorkbook(await f.arrayBuffer()); } catch (e) { return { gagal: e.message }; }
  return { t, hasil: await periksaBaris(rows, t.id) };
}

/** Baca file dan kembalikan hasil pemeriksaan tanpa menyimpan apa pun. */
export async function periksaImport(fd) {
  const { gagal, hasil } = await proses(fd);
  return gagal ? { gagal } : { hasil };
}

/** File diperiksa ulang di server, lalu baris yang valid disimpan. */
export async function simpanImport(fd) {
  const { gagal, t, hasil } = await proses(fd);
  if (gagal) return { gagal };
  const tersimpan = await simpanBaris(hasil, t.id);
  if (!tersimpan) return { gagal: "Tidak ada baris yang disimpan. Periksa ulang file dan status RKAS." };
  revalidatePath("/", "layout");
  return { tersimpan, sisa: hasil.filter((h) => h.status === "error") };
}
