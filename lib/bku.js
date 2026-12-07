import { q } from "./db";

/** Pengaruh satu baris BKU terhadap saldo bank & tunai. */
export function efek(r) {
  const n = Number(r.nominal || 0);
  const m = r.media === "tunai" ? "tunai" : "bank";
  const e = { bank: 0, tunai: 0 };
  switch (r.jenis) {
    case "penerimaan":
    case "pajak_pungut":
    case "bunga":
      e[m] += n; break;
    case "pengeluaran":
    case "pajak_setor":
    case "biaya_bank":
      e[m] -= n; break;
    case "tarik_tunai":
      e.bank -= n; e.tunai += n; break;
    case "setor_tunai":
      e.tunai -= n; e.bank += n; break;
  }
  return e;
}

/** Kolom debit/kredit pada BKU umum. Pindah buku (tarik/setor tunai) tampil di kedua sisi. */
export function debitKredit(r) {
  const n = Number(r.nominal || 0);
  if (["penerimaan", "pajak_pungut", "bunga"].includes(r.jenis)) return { debit: n, kredit: 0 };
  if (["pengeluaran", "pajak_setor", "biaya_bank"].includes(r.jenis)) return { debit: 0, kredit: n };
  return { debit: n, kredit: n };
}

export const ORDER = "tanggal, COALESCE(parent_id, id), id";

export async function renumber(tahunId) {
  await q(
    `UPDATE bku b SET no_urut = s.rn FROM (
       SELECT id, row_number() OVER (ORDER BY ${ORDER}) AS rn FROM bku WHERE tahun_id = $1
     ) s WHERE b.id = s.id AND b.no_urut IS DISTINCT FROM s.rn`,
    [tahunId]
  );
}

/** Ambil BKU satu tahun + saldo berjalan (total, bank, tunai). */
export async function bkuDenganSaldo(tahunId) {
  const rows = await q(`SELECT b.*, b.tanggal::text AS tgl FROM bku b WHERE tahun_id = $1 ORDER BY ${ORDER}`, [tahunId]);
  let bank = 0, tunai = 0;
  return rows.map((r) => {
    const e = efek(r);
    bank += e.bank; tunai += e.tunai;
    return { ...r, ...debitKredit(r), saldo_bank: bank, saldo_tunai: tunai, saldo: bank + tunai, bulan: Number(r.tgl.slice(5, 7)) };
  });
}

export function saldoAkhir(rows, sampaiBulan = 12) {
  let bank = 0, tunai = 0;
  for (const r of rows) {
    if (r.bulan > sampaiBulan) break;
    bank = r.saldo_bank; tunai = r.saldo_tunai;
  }
  return { bank, tunai, total: bank + tunai };
}
