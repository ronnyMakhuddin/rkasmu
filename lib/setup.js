import { readFileSync } from "fs";
import { gunzipSync } from "zlib";
import path from "path";
import { q, one, execScript } from "./db";
import { KOMPONEN, KEGIATAN_SMK } from "./constants";

const dataDir = () => path.join(process.cwd(), "data");

export async function migrate() {
  const sql = readFileSync(path.join(process.cwd(), "lib", "schema.sql"), "utf8");
  await execScript(sql);
}

function komponenFor(sub) {
  const k = KOMPONEN.find((x) => (sub || "").toLowerCase().includes(x.match.toLowerCase()));
  return k ? k.kode : null;
}

export async function seedReferensi({ force = false } = {}) {
  const c = await one("SELECT (SELECT count(*) FROM ref_barang)::int AS b, (SELECT count(*) FROM ref_kegiatan)::int AS k, (SELECT count(*) FROM ref_rekening)::int AS r");
  const res = { kegiatan: c.k, rekening: c.r, barang: c.b };

  if (force || c.k === 0) {
    const keg = [...JSON.parse(readFileSync(path.join(dataDir(), "ref-kegiatan.json"), "utf8")), ...KEGIATAN_SMK];
    await q(
      `INSERT INTO ref_kegiatan (kode, program, sub_program, uraian, komponen)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[])
       ON CONFLICT (kode) DO UPDATE SET program=EXCLUDED.program, sub_program=EXCLUDED.sub_program, uraian=EXCLUDED.uraian, komponen=EXCLUDED.komponen`,
      [keg.map((x) => x.kode), keg.map((x) => x.program), keg.map((x) => x.sub_program), keg.map((x) => x.uraian), keg.map((x) => komponenFor(x.sub_program))]
    );
    res.kegiatan = keg.length;
  }

  if (force || c.r === 0) {
    const rek = JSON.parse(readFileSync(path.join(dataDir(), "ref-rekening.json"), "utf8"));
    await q(
      `INSERT INTO ref_rekening (kode, nama, ppn, pph4, blok, sppd, jenis)
       SELECT * FROM unnest($1::text[], $2::text[], $3::bool[], $4::bool[], $5::text[], $6::bool[], $7::text[])
       ON CONFLICT (kode) DO UPDATE SET nama=EXCLUDED.nama, ppn=EXCLUDED.ppn, pph4=EXCLUDED.pph4, blok=EXCLUDED.blok, sppd=EXCLUDED.sppd, jenis=EXCLUDED.jenis`,
      [rek.map((x) => x.kode), rek.map((x) => x.nama), rek.map((x) => x.ppn), rek.map((x) => x.pph4), rek.map((x) => x.blok), rek.map((x) => x.sppd), rek.map((x) => x.jenis)]
    );
    res.rekening = rek.length;
  }

  if (force || c.b === 0) {
    const bar = JSON.parse(gunzipSync(readFileSync(path.join(dataDir(), "ref-barang.json.gz"))).toString("utf8"));
    const CH = 2500;
    for (let i = 0; i < bar.length; i += CH) {
      const part = bar.slice(i, i + CH);
      await q(
        `INSERT INTO ref_barang (id, kode_rekening, nama, satuan, harga_maks, blok)
         SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::numeric[], $6::text[])
         ON CONFLICT (id) DO UPDATE SET kode_rekening=EXCLUDED.kode_rekening, nama=EXCLUDED.nama, satuan=EXCLUDED.satuan, harga_maks=EXCLUDED.harga_maks, blok=EXCLUDED.blok`,
        [part.map((x) => x[0]), part.map((x) => x[1]), part.map((x) => x[2]), part.map((x) => x[3]), part.map((x) => x[4]), part.map((x) => x[5])]
      );
    }
    res.barang = bar.length;
  }
  return res;
}

export const SCHEMA_VERSI = 2;
let _schemaOk = null;

/** Jalankan migrasi otomatis sekali per instance bila versi skema DB lebih lama. */
export function ensureSchema() {
  if (!_schemaOk) {
    _schemaOk = (async () => {
      let v = 0;
      try { v = (await one("SELECT versi FROM schema_meta WHERE id=1"))?.versi || 0; } catch {}
      if (v < SCHEMA_VERSI) await migrate();
    })().catch((e) => { _schemaOk = null; throw e; });
  }
  return _schemaOk;
}

export async function isInstalled() {
  try {
    const r = await one("SELECT count(*)::int AS n FROM users");
    return r.n > 0;
  } catch {
    return false;
  }
}
