import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

const DEFAULT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#065f46"/><path d="M32 14 8 26l24 12 20-10v14h4V26L32 14zm-14 22v8c0 4 6 8 14 8s14-4 14-8v-8l-14 7-14-7z" fill="#fbbf24"/></svg>`;

// Logo sekolah (publik): dipakai di sidebar, login, kop surat, dan favicon.
export async function GET() {
  let logo = null;
  try { logo = (await one("SELECT logo_url FROM sekolah WHERE id=1"))?.logo_url; } catch {}
  const m = logo && /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(logo);
  if (!m) return new Response(DEFAULT_SVG, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=300" } });
  return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": "public, max-age=86400" } });
}
