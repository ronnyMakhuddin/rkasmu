import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { bkuDenganSaldo, efek } from "@/lib/bku";
import { BULAN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import BulanPicker from "@/components/BulanPicker";
import { angka, tgl } from "@/lib/format";
import Link from "next/link";

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const bulan = Number(sp?.bulan || 0);
  const jenis = sp?.jenis === "tunai" ? "tunai" : "bank";
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const all = (await bkuDenganSaldo(t.id)).map((r) => ({ ...r, e: efek(r)[jenis] })).filter((r) => r.e !== 0);
  let saldo = 0, awal = 0;
  const list = [];
  for (const r of all) {
    saldo += r.e;
    if (bulan && r.bulan < bulan) awal = saldo;
    if (!bulan || r.bulan === bulan) list.push({ ...r, saldoJ: saldo });
  }
  const judul = jenis === "tunai" ? "BUKU PEMBANTU KAS TUNAI" : "BUKU PEMBANTU BANK";
  const tAkhir = bulan ? new Date(t.tahun, bulan, 0) : new Date(t.tahun, 11, 31);
  return (
    <>
      <PrintBar title={judul}>
        <Link href={`?jenis=bank${bulan ? `&bulan=${bulan}` : ""}`} className={`btn-sm ${jenis === "bank" ? "btn-primary" : "btn-outline"}`}>Bank</Link>
        <Link href={`?jenis=tunai${bulan ? `&bulan=${bulan}` : ""}`} className={`btn-sm ${jenis === "tunai" ? "btn-primary" : "btn-outline"}`}>Tunai</Link>
        <BulanPicker base="/cetak/pembantu" bulan={bulan} extra={`jenis=${jenis}`} />
      </PrintBar>
      <div className="sheet" style={{ fontSize: 11 }}>
        <Kop s={s} judul={judul} sub={bulan ? `Bulan ${BULAN[bulan - 1]} ${t.tahun}` : `Tahun ${t.tahun}`} />
        <Identitas s={s} t={t} extra={jenis === "bank" ? [["Bank / No. Rekening", [s.bank_nama, s.bank_rekening].filter(Boolean).join(" / ")]] : []} />
        <table className="lap">
          <thead><tr><th>No BKU</th><th>Tanggal</th><th>No. Bukti</th><th>Uraian</th><th>Debit</th><th>Kredit</th><th>Saldo</th></tr></thead>
          <tbody>
            {bulan > 0 && <tr><td /><td /><td /><td><i>Saldo bulan lalu</i></td><td /><td /><td className="r">{angka(awal)}</td></tr>}
            {list.map((r) => (
              <tr key={r.id}><td className="c">{r.no_urut}</td><td style={{ whiteSpace: "nowrap" }}>{tgl(r.tgl)}</td><td>{r.no_bukti}</td><td>{r.uraian}</td>
                <td className="r">{r.e > 0 ? angka(r.e) : ""}</td><td className="r">{r.e < 0 ? angka(-r.e) : ""}</td><td className="r">{angka(r.saldoJ)}</td></tr>
            ))}
            <tr><td colSpan={4} className="r"><b>Jumlah</b></td><td className="r"><b>{angka(list.filter((r) => r.e > 0).reduce((a, b) => a + b.e, 0))}</b></td><td className="r"><b>{angka(-list.filter((r) => r.e < 0).reduce((a, b) => a + b.e, 0))}</b></td><td className="r"><b>{angka(list.length ? list[list.length - 1].saldoJ : awal)}</b></td></tr>
          </tbody>
        </table>
        <Ttd kota={s.kota_ttd} tanggal={tAkhir} items={[{ atas: "Menyetujui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }]} />
      </div>
    </>
  );
}
