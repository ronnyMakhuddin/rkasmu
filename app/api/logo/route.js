import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

// Logo sekolah (publik): dipakai di sidebar, login, kop surat, dan favicon.
export async function GET(req) {
  let logo = null;
  try { logo = (await one("SELECT logo_url FROM sekolah WHERE id=1"))?.logo_url; } catch {}
  const m = logo && /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(logo);
  if (!m) return Response.redirect(new URL("/logo.png", req.url), 307);
  return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": "public, max-age=86400" } });
}
