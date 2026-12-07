import { one } from "@/lib/db";
import { getSekolah, getTahunAktif } from "@/lib/tahun";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { BULAN } from "@/lib/constants";
import { Kop, Ttd, Identitas } from "@/components/cetak";
import PrintBar from "@/components/PrintBar";
import BulanPicker from "@/components/BulanPicker";
import { rp } from "@/lib/format";

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const bulan = Number(sp?.bulan || new Date().getMonth() + 1);
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  const rows = await bkuDenganSaldo(t.id);
  const r = await one("SELECT * FROM rekonsiliasi WHERE tahun_id=$1 AND bulan=$2", [t.id, bulan]);
  const sal = saldoAkhir(rows, bulan);
  const rk = Number(r?.saldo_rekening_koran || 0);
  const tAkhir = new Date(t.tahun, bulan, 0);
  return (
    <>
      <PrintBar title="Berita Acara Rekonsiliasi"><BulanPicker base="/cetak/rekonsiliasi" bulan={bulan} semua={false} /></PrintBar>
      <div className="sheet" style={{ fontSize: 13 }}>
        <Kop s={s} judul="BERITA ACARA REKONSILIASI BANK" sub={`Bulan ${BULAN[bulan - 1]} ${t.tahun}`} />
        <Identitas s={s} t={t} extra={[["Bank", s.bank_nama], ["Nomor Rekening", s.bank_rekening], ["Atas Nama", s.bank_atas_nama]]} />
        <table className="lap" style={{ marginTop: 8 }}>
          <tbody>
            <tr><td>Saldo bank menurut Buku Kas Umum per {tAkhir.getDate()} {BULAN[bulan - 1]} {t.tahun}</td><td className="r">{rp(sal.bank)}</td></tr>
            <tr><td>Saldo menurut rekening koran bank</td><td className="r">{r ? rp(rk) : "-"}</td></tr>
            <tr><td><b>Selisih</b></td><td className="r"><b>{r ? rp(rk - sal.bank) : "-"}</b></td></tr>
          </tbody>
        </table>
        <p style={{ marginTop: 8 }}>Penjelasan selisih: {r?.catatan || (r && rk === sal.bank ? "Tidak terdapat selisih, saldo BKU sesuai rekening koran." : "......................................................................")}</p>
        <p style={{ fontSize: 11 }}>Lampiran: fotokopi rekening koran bulan {BULAN[bulan - 1]} {t.tahun}.</p>
        <Ttd kota={s.kota_ttd} tanggal={tAkhir} items={[{ atas: "Mengetahui,", jabatan: "Kepala Sekolah", nama: s.kepsek_nama, nip: s.kepsek_nip || "" }, { jabatan: "Bendahara BOS", nama: s.bendahara_nama, nip: s.bendahara_nip || "" }]} />
      </div>
    </>
  );
}
