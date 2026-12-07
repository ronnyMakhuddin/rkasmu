import { neon } from "@neondatabase/serverless";

// Satu fungsi query untuk Neon (produksi/Vercel) maupun Postgres lokal (pengembangan).
let _neon = null;
let _pool = null;

function url() {
  const u = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!u) throw new Error("DATABASE_URL belum diatur. Tambahkan di Environment Variables Vercel.");
  return u;
}

function isLocal(u) {
  return /@(localhost|127\.0\.0\.1)(:|\/)/.test(u);
}

/** Jalankan query dengan parameter $1, $2, ... dan kembalikan array baris. */
export async function q(text, params = []) {
  const u = url();
  if (isLocal(u)) {
    if (!_pool) {
      const { Pool } = await import("pg");
      _pool = new Pool({ connectionString: u });
    }
    const r = await _pool.query(text, params);
    return r.rows;
  }
  if (!_neon) _neon = neon(u);
  return _neon.query(text, params);
}

export async function one(text, params = []) {
  const rows = await q(text, params);
  return rows[0] || null;
}

/** Jalankan beberapa statement SQL mentah (tanpa parameter) satu per satu. */
export async function execScript(script) {
  const stmts = script
    .split(/;\s*\n/)
    .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);
  for (const s of stmts) await q(s);
}

export const num = (v) => Number(v || 0);
