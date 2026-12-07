import { q } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { Kwitansi, Nota } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import { BULAN } from "@/lib/constants";

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const bulan = Number(sp?.bulan || new Date().getMonth() + 1);
  const withNota = sp?.nota === "1";
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const list = await q(
    `SELECT b.*, b.tanggal::text AS tgl, sd.nama AS sumber_nama FROM bku b LEFT JOIN sumber_dana sd ON sd.id=b.sumber_dana_id
     WHERE b.tahun_id=$1 AND b.jenis='pengeluaran' AND extract(month from b.tanggal)=$2 ORDER BY b.no_urut`, [t.id, bulan]);
  const rin = list.length ? await q("SELECT * FROM bku_rincian WHERE bku_id = ANY($1::int[]) ORDER BY id", [list.map((x) => x.id)]) : [];
  return (
    <>
      <PrintBar title={`Kwitansi${withNota ? " & Nota" : ""} ${BULAN[bulan - 1]} ${t.tahun} (${list.length})`} />
      {list.length === 0 && <p className="no-print text-center font-sans text-slate-500">Tidak ada belanja pada bulan ini.</p>}
      {list.map((b) => (
        <div key={b.id}>
          <Kwitansi s={s} b={b} />
          {withNota && <Nota s={s} b={b} rincian={rin.filter((r) => r.bku_id === b.id)} />}
        </div>
      ))}
    </>
  );
}
