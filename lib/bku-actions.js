"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, one } from "./db";
import { requireUser } from "./auth";
import { getTahunAktif, getSekolah } from "./tahun";
import { renumber, bkuDenganSaldo } from "./bku";

const PREFIX = { pengeluaran: null, penerimaan: "TRM", tarik_tunai: "TT", setor_tunai: "ST", bunga: "BG", biaya_bank: "ADM", pajak_setor: "PJK" };

async function nextBukti(tahunId, prefix) {
  const r = await one("SELECT count(*)::int AS n FROM bku WHERE tahun_id=$1 AND no_bukti LIKE $2", [tahunId, prefix + "-%"]);
  return `${prefix}-${String(r.n + 1).padStart(3, "0")}`;
}

function saldoPada(rows, tanggal) {
  let bank = 0, tunai = 0;
  for (const r of rows) { if (r.tgl > tanggal) break; bank = r.saldo_bank; tunai = r.saldo_tunai; }
  return { bank, tunai };
}

export async function simpanTransaksi(fd) {
  const me = await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const s = await getSekolah();
  const jenis = String(fd.get("jenis"));
  const tanggal = String(fd.get("tanggal"));
  const nominal = Math.round(Number(fd.get("nominal") || 0));
  if (!tanggal || nominal <= 0) redirect(`/penatausahaan/bku/baru?jenis=${jenis}&err=nominal`);
  if (!tanggal.startsWith(String(t.tahun))) redirect(`/penatausahaan/bku/baru?jenis=${jenis}&err=tahun`);

  const rows = await bkuDenganSaldo(t.id);
  const sal = saldoPada(rows, tanggal);
  const batas = Number(s.batas_kas_tunai || 5000000);
  if (jenis === "tarik_tunai" && sal.tunai + nominal > batas) redirect(`/penatausahaan/bku/baru?jenis=${jenis}&err=batas`);

  let media = ["pengeluaran", "penerimaan"].includes(jenis) ? String(fd.get("media") || "bank") : jenis === "setor_tunai" ? "tunai" : "bank";
  let item = null;
  let sumberId = Number(fd.get("sumber_dana_id")) || null;
  if (jenis === "pengeluaran") {
    item = await one(`SELECT r.*, r.jumlah - COALESCE((SELECT sum(nominal) FROM bku b WHERE b.rkas_item_id=r.id AND b.jenis='pengeluaran'),0) AS sisa FROM rkas_item r WHERE r.id=$1`, [Number(fd.get("rkas_item_id"))]);
    if (!item) redirect(`/penatausahaan/bku/baru?err=item`);
    if (nominal > Number(item.sisa) + 0.5) redirect(`/penatausahaan/bku/baru?err=sisa`);
    sumberId = item.sumber_dana_id;
  }
  const pj = Object.fromEntries(["ppn", "pph21", "pph22", "pph23", "pph4"].map((k) => [k, Math.round(Number(fd.get(k) || 0))]));
  let noBukti = String(fd.get("no_bukti") || "").trim();
  if (!noBukti) noBukti = await nextBukti(t.id, PREFIX[jenis] || (media === "tunai" ? "BPU" : "BNU"));

  const row = await one(
    `INSERT INTO bku (tahun_id, tanggal, no_bukti, jenis, media, uraian, nominal, sumber_dana_id, rkas_item_id, kegiatan_kode, rekening_kode,
       penerima, penerima_alamat, penerima_npwp, penerima_rekening, ppn, pph21, pph22, pph23, pph4, catatan, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) RETURNING id`,
    [t.id, tanggal, noBukti, jenis, media, fd.get("uraian"), nominal, sumberId, item?.id || null, item?.kegiatan_kode || null, item?.rekening_kode || null,
      fd.get("penerima") || null, fd.get("penerima_alamat") || null, fd.get("penerima_npwp") || null, fd.get("penerima_rekening") || null,
      pj.ppn, pj.pph21, pj.pph22, pj.pph23, pj.pph4, fd.get("catatan") || null, me.id]
  );

  if (jenis === "pengeluaran") {
    const LBL = { ppn: "PPN", pph21: "PPh21", pph22: "PPh22", pph23: "PPh23", pph4: "PPh4(2)" };
    for (const [k, v] of Object.entries(pj)) {
      if (v > 0) {
        await q(`INSERT INTO bku (tahun_id, parent_id, tanggal, no_bukti, jenis, media, uraian, nominal, sumber_dana_id, jenis_pajak)
                 VALUES ($1,$2,$3,$4,'pajak_pungut',$5,$6,$7,$8,$9)`,
          [t.id, row.id, tanggal, noBukti, media, `Terima ${LBL[k]} — ${fd.get("uraian")}`, v, sumberId, LBL[k]]);
      }
    }
    const ur = fd.getAll("r_uraian"), vol = fd.getAll("r_volume"), sat = fd.getAll("r_satuan"), hrg = fd.getAll("r_harga");
    for (let i = 0; i < ur.length; i++) {
      if (String(ur[i]).trim()) await q("INSERT INTO bku_rincian (bku_id, uraian, volume, satuan, harga_satuan) VALUES ($1,$2,$3,$4,$5)", [row.id, ur[i], Number(vol[i] || 0), sat[i] || null, Number(hrg[i] || 0)]);
    }
  }
  await renumber(t.id);
  revalidatePath("/penatausahaan/bku");
  redirect(jenis === "pengeluaran" ? `/penatausahaan/bku/${row.id}?baru=1` : "/penatausahaan/bku?ok=1");
}

export async function hapusTransaksi(fd) {
  await requireUser(["admin", "bendahara"]);
  const t = await getTahunAktif();
  const id = Number(fd.get("id"));
  const r = await one("SELECT * FROM bku WHERE id=$1", [id]);
  if (r?.jenis === "pajak_setor") await q("UPDATE bku SET setor_id=NULL WHERE setor_id=$1", [id]);
  await q("DELETE FROM bku WHERE id=$1", [id]);
  await renumber(t.id);
  redirect("/penatausahaan/bku?ok=hapus");
}

export async function ubahHeader(fd) {
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const id = Number(fd.get("id"));
  const tanggal = String(fd.get("tanggal"));
  await q(`UPDATE bku SET tanggal=$2, no_bukti=$3, uraian=$4, penerima=$5, penerima_alamat=$6, penerima_npwp=$7, penerima_rekening=$8, catatan=$9 WHERE id=$1`,
    [id, tanggal, fd.get("no_bukti"), fd.get("uraian"), fd.get("penerima") || null, fd.get("penerima_alamat") || null, fd.get("penerima_npwp") || null, fd.get("penerima_rekening") || null, fd.get("catatan") || null]);
  await q("UPDATE bku SET tanggal=$2, no_bukti=$3 WHERE parent_id=$1", [id, tanggal, fd.get("no_bukti")]);
  await renumber(t.id);
  redirect(`/penatausahaan/bku/${id}?ok=1`);
}

export async function simpanSpj(fd) {
  await requireUser(["admin", "bendahara", "operator", "kepsek"]);
  const id = Number(fd.get("id"));
  const spj = {};
  for (const [k, v] of fd.entries()) if (k.startsWith("spj_")) spj[k.slice(4)] = v === "on";
  spj._verifikasi = fd.get("verifikasi") === "on";
  await q("UPDATE bku SET spj=$2::jsonb WHERE id=$1", [id, JSON.stringify(spj)]);
  revalidatePath(`/penatausahaan/bku/${id}`);
  redirect(`/penatausahaan/bku/${id}?ok=spj`);
}

export async function simpanRincian(fd) {
  await requireUser(["admin", "bendahara", "operator"]);
  const id = Number(fd.get("id"));
  await q("DELETE FROM bku_rincian WHERE bku_id=$1", [id]);
  const ur = fd.getAll("r_uraian"), vol = fd.getAll("r_volume"), sat = fd.getAll("r_satuan"), hrg = fd.getAll("r_harga");
  for (let i = 0; i < ur.length; i++) {
    if (String(ur[i]).trim()) await q("INSERT INTO bku_rincian (bku_id, uraian, volume, satuan, harga_satuan) VALUES ($1,$2,$3,$4,$5)", [id, ur[i], Number(vol[i] || 0), sat[i] || null, Number(hrg[i] || 0)]);
  }
  redirect(`/penatausahaan/bku/${id}?ok=rincian`);
}

export async function catatAset(fd) {
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  const id = Number(fd.get("id"));
  const b = await one("SELECT * FROM bku WHERE id=$1", [id]);
  const ada = await one("SELECT count(*)::int AS n FROM aset WHERE bku_id=$1", [id]);
  if (b && ada.n === 0) {
    const nb = await one("SELECT count(DISTINCT no_bast)::int AS n FROM aset WHERE tahun_id=$1 AND no_bast IS NOT NULL", [t.id]);
    const noBast = `${String(nb.n + 1).padStart(3, "0")}/BAST/BOS/${t.tahun}`;
    const rin = await q("SELECT * FROM bku_rincian WHERE bku_id=$1 ORDER BY id", [id]);
    const list = rin.length ? rin : [{ uraian: b.uraian, volume: 1, satuan: "Unit", harga_satuan: b.nominal }];
    for (const r of list) {
      await q(`INSERT INTO aset (tahun_id, bku_id, kode_rekening, nama, jumlah, satuan, harga_satuan, tanggal_perolehan, no_bast, tanggal_bast)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$8)`, [t.id, id, b.rekening_kode, r.uraian, r.volume, r.satuan, r.harga_satuan, b.tanggal, noBast]);
    }
  }
  redirect(`/penatausahaan/bku/${id}?ok=aset`);
}
