import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getTahunAktif, getSekolah, getSumberDana } from "@/lib/tahun";
import { bkuDenganSaldo, saldoAkhir } from "@/lib/bku";
import { simpanTransaksi } from "@/lib/bku-actions";
import { today } from "@/lib/format";
import { PageHeader, Card, Alert } from "@/components/ui";
import BkuForm from "@/components/BkuForm";

const ERR = {
  nominal: "Tanggal dan nominal wajib diisi.",
  tahun: "Tanggal transaksi harus berada di tahun anggaran aktif.",
  batas: "Penarikan ditolak: saldo kas tunai akan melebihi batas maksimal (Rp 5.000.000). Bayar non-tunai langsung ke rekening penerima.",
  item: "Pilih rincian RKAS.",
  sisa: "Nominal melebihi sisa anggaran pada rincian RKAS. Lakukan revisi RKAS bila perlu.",
};

export default async function Baru({ searchParams }) {
  await requireUser(["admin", "bendahara", "operator"]);
  const sp = await searchParams;
  const t = await getTahunAktif();
  const s = await getSekolah();
  const [rkas, sumber, rekening, rows] = await Promise.all([
    q(`SELECT r.*, r.jumlah - COALESCE((SELECT sum(nominal) FROM bku b WHERE b.rkas_item_id=r.id AND b.jenis='pengeluaran'),0) AS sisa
       FROM rkas_item r WHERE r.tahun_id=$1 ORDER BY r.komponen, r.kegiatan_kode, r.id`, [t.id]),
    getSumberDana(t.id),
    q("SELECT kode, nama, blok, ppn, pph4 FROM ref_rekening"),
    bkuDenganSaldo(t.id),
  ]);
  const sal = saldoAkhir(rows);
  const y = String(t.tahun);
  const tgl = today().startsWith(y) ? today() : `${y}-01-02`;
  return (
    <>
      <PageHeader title="Catat Transaksi BKU" subtitle="Satu bukti = satu baris. Tanggal harus sama dengan kwitansi/bukti transfer." >
        <Link href="/penatausahaan/bku" className="btn-outline">Kembali</Link>
      </PageHeader>
      <div className="space-y-4">
        {sp?.err && <Alert tone="red">{ERR[sp.err]}</Alert>}
        {t.status_rkas !== "disahkan" && <Alert tone="yellow">RKAS TA {t.tahun} belum disahkan. Pengeluaran seharusnya dilakukan setelah RKAS disahkan Kepala Sekolah & Komite.</Alert>}
        <Card>
          <BkuForm action={simpanTransaksi} rkas={rkas} sumber={sumber} rekening={rekening} ppnPersen={Number(s.ppn_persen || 11)} jenisAwal={sp?.jenis || "pengeluaran"} today={tgl} saldo={sal} batasTunai={Number(s.batas_kas_tunai || 5000000)} />
        </Card>
      </div>
    </>
  );
}
