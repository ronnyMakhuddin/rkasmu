import { q } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { cekLarangan } from "@/lib/aturan";

// Pencarian referensi barang/jasa ARKAS 2027 (HPS/harga maksimal)
export async function GET(req) {
  if (!(await getSession())) return Response.json([], { status: 401 });
  const sp = new URL(req.url).searchParams;
  const term = (sp.get("q") || "").trim();
  const rek = sp.get("rek") || "";
  const words = term.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  const params = [];
  const where = [];
  words.forEach((w) => { params.push(`%${w}%`); where.push(`lower(b.nama) LIKE $${params.length}`); });
  if (rek) { params.push(rek); where.push(`b.kode_rekening = $${params.length}`); }
  if (!where.length) return Response.json([]);
  const rows = await q(
    `SELECT b.id, b.nama, b.satuan, b.harga_maks, b.kode_rekening, b.blok, r.nama AS rekening_nama
     FROM ref_barang b LEFT JOIN ref_rekening r ON r.kode = b.kode_rekening
     WHERE ${where.join(" AND ")} ORDER BY length(b.nama), b.nama LIMIT 30`,
    params
  );
  return Response.json(rows.map((r) => ({ ...r, larangan: cekLarangan(r.nama, r.rekening_nama) })));
}
