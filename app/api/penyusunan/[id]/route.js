import { one } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Bukti tahapan penyusunan (foto rapat, notulen, daftar hadir) — hanya untuk pengguna yang sudah masuk.
export async function GET(_req, { params }) {
  if (!(await getSession())) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });
  const id = Number((await params).id);
  const b = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await one("SELECT nama, mime, data FROM penyusunan_berkas WHERE id=$1", [id]) : null;
  if (!b) return new Response("Berkas tidak ditemukan.", { status: 404 });
  return new Response(Buffer.from(b.data, "base64"), {
    headers: {
      "content-type": b.mime, "x-content-type-options": "nosniff", "cache-control": "private, max-age=3600",
      "content-disposition": `${/^image\/|pdf$/.test(b.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(b.nama || `berkas-${id}`).replace(/['()*]/g, "")}`,
    },
  });
}
