import Link from "next/link";
import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { BULAN } from "@/lib/constants";
import { rp } from "@/lib/format";
import { PageHeader, Card, Badge, Alert } from "@/components/ui";

async function simpan(fd) {
  "use server";
  await requireUser(["admin", "bendahara", "operator"]);
  const t = await getTahunAktif();
  await q(`INSERT INTO rekonsiliasi (tahun_id, bulan, saldo_rekening_koran, catatan) VALUES ($1,$2,$3,$4)
           ON CONFLICT (tahun_id, bulan) DO UPDATE SET saldo_rekening_koran=EXCLUDED.saldo_rekening_koran, catatan=EXCLUDED.catatan`,
    [t.id, Number(fd.get("bulan")), Number(fd.get("saldo") || 0), fd.get("catatan") || null]);
  revalidatePath("/penatausahaan/rekonsiliasi");
}

export default async function Rekonsiliasi() {
  const me = await requireUser();
  const t = await getTahunAktif();
  const rows = await bkuDenganSaldo(t.id);
  const rek = await q("SELECT * FROM rekonsiliasi WHERE tahun_id=$1", [t.id]);
  return (
    <>
      <PageHeader title="Rekonsiliasi Bank" subtitle="Cocokkan saldo bank di BKU dengan rekening koran setiap akhir bulan" />
      <div className="mb-4"><Alert tone="blue">Rekening BOS wajib atas nama lembaga sekolah. Selisih harus dijelaskan (bunga, biaya administrasi, transaksi belum dicatat). Jangan menyetorkan kembali dana BOSP yang sudah dicairkan ke rekening BOS.</Alert></div>
      <Card bodyClass="overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Bulan</th><th className="num">Saldo Bank (BKU)</th><th>Saldo Rekening Koran</th><th className="num">Selisih</th><th>Catatan</th><th></th></tr></thead>
          <tbody>
            {BULAN.map((b, i) => {
              const sb = saldoAkhir(rows, i + 1).bank;
              const r = rek.find((x) => x.bulan === i + 1);
              const sel = r ? Number(r.saldo_rekening_koran) - sb : null;
              return (
                <tr key={b}>
                  <td className="font-medium">{b}</td>
                  <td className="num">{rp(sb, false)}</td>
                  <td colSpan={canEdit(me) ? 1 : 1}>
                    {canEdit(me) ? (
                      <form action={simpan} id={`f${i}`} className="flex gap-2">
                        <input type="hidden" name="bulan" value={i + 1} />
                        <input name="saldo" type="number" defaultValue={r ? Number(r.saldo_rekening_koran) : ""} className="input w-40" />
                      </form>
                    ) : rp(r?.saldo_rekening_koran, false)}
                  </td>
                  <td className="num">{sel === null ? "-" : sel === 0 ? <Badge tone="green">cocok</Badge> : <span className="font-semibold text-red-600">{rp(sel, false)}</span>}</td>
                  <td>{canEdit(me) ? <input form={`f${i}`} name="catatan" defaultValue={r?.catatan || ""} className="input min-w-48" /> : r?.catatan}</td>
                  <td className="whitespace-nowrap">
                    {canEdit(me) && <button form={`f${i}`} className="btn-outline btn-sm">Simpan</button>}{" "}
                    <Link target="_blank" href={`/cetak/rekonsiliasi?bulan=${i + 1}`} className="btn-ghost btn-sm">Cetak</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
