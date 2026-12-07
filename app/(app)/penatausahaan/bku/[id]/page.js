import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { requireUser, canEdit, canApprove } from "@/lib/auth";
import { JENIS_BKU, komponenNama } from "@/lib/constants";
import { spjStatus } from "@/lib/spj";
import { hapusTransaksi, ubahHeader, simpanSpj, simpanRincian, catatAset } from "@/lib/bku-actions";
import { rp, tgl, isoDate, terbilang } from "@/lib/format";
import { PageHeader, Card, Badge, Alert, Field } from "@/components/ui";
import RincianEditor from "@/components/RincianEditor";
import { Printer, FileText, Receipt, PackageCheck, ClipboardCheck } from "lucide-react";

export default async function Detail({ params, searchParams }) {
  const me = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const b = await one(
    `SELECT b.*, b.tanggal::text AS tgl, r.nama AS rekening_nama, r.blok, r.sppd, i.komponen, i.kegiatan_uraian, i.uraian AS item_uraian, sd.nama AS sumber_nama
     FROM bku b LEFT JOIN ref_rekening r ON r.kode=b.rekening_kode LEFT JOIN rkas_item i ON i.id=b.rkas_item_id LEFT JOIN sumber_dana sd ON sd.id=b.sumber_dana_id
     WHERE b.id=$1`, [Number(id)]);
  if (!b) notFound();
  const [anak, rincian, aset] = await Promise.all([
    q("SELECT b.*, s.tanggal::text AS tgl_setor, s.ntpn AS ntpn_setor FROM bku b LEFT JOIN bku s ON s.id=b.setor_id WHERE b.parent_id=$1 ORDER BY b.id", [b.id]),
    q("SELECT * FROM bku_rincian WHERE bku_id=$1 ORDER BY id", [b.id]),
    q("SELECT * FROM aset WHERE bku_id=$1 ORDER BY id", [b.id]),
  ]);
  const st = b.jenis === "pengeluaran" ? spjStatus(b) : null;
  const pajak = anak.reduce((a, x) => a + Number(x.nominal), 0);
  const modal = ["BMM", "BMA"].includes(b.blok);
  const MSG = { 1: "Perubahan disimpan.", spj: "Checklist SPJ disimpan.", rincian: "Rincian disimpan.", aset: "Barang dicatat ke daftar aset dengan nomor BAST." };

  return (
    <>
      <PageHeader title={b.uraian} subtitle={`BKU No. ${b.no_urut} · ${b.no_bukti} · ${tgl(b.tgl)} · ${JENIS_BKU[b.jenis]?.label}`}>
        <Link href="/penatausahaan/bku" className="btn-outline">Kembali</Link>
      </PageHeader>
      <div className="space-y-4">
        {sp?.baru && <Alert tone="green" title="Transaksi tersimpan">Lengkapi rincian, cetak kwitansi/nota, dan centang kelengkapan SPJ di bawah.</Alert>}
        {sp?.ok && <Alert tone="green">{MSG[sp.ok]}</Alert>}

        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Ringkasan" className="lg:col-span-2">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div><dt className="label">Nominal bruto</dt><dd className="text-lg font-bold text-slate-900">{rp(b.nominal)}</dd><dd className="text-xs italic text-slate-500">{terbilang(b.nominal)}</dd></div>
              {b.jenis === "pengeluaran" && <div><dt className="label">Pajak dipungut / dibayar neto</dt><dd className="font-semibold">{rp(pajak)} / {rp(Number(b.nominal) - pajak)}</dd></div>}
              <div><dt className="label">Media</dt><dd><Badge tone={b.media === "tunai" ? "yellow" : "blue"}>{b.media}</Badge></dd></div>
              <div><dt className="label">Sumber dana</dt><dd>{b.sumber_nama || "-"}</dd></div>
              {b.rkas_item_id && <div className="sm:col-span-2"><dt className="label">Kegiatan / Komponen</dt><dd>{b.kegiatan_kode} {b.kegiatan_uraian} · {b.komponen}. {komponenNama(b.komponen)}</dd></div>}
              {b.rekening_kode && <div className="sm:col-span-2"><dt className="label">Rekening</dt><dd>{b.rekening_kode} {b.rekening_nama} <Badge>{b.blok}</Badge></dd></div>}
              {b.penerima && <div className="sm:col-span-2"><dt className="label">Penerima</dt><dd>{b.penerima}{b.penerima_npwp ? ` · NPWP ${b.penerima_npwp}` : ""}{b.penerima_rekening ? ` · Rek. ${b.penerima_rekening}` : ""}</dd></div>}
            </dl>
            {anak.length > 0 && (
              <table className="tbl mt-4">
                <thead><tr><th>Pajak</th><th className="num">Nominal</th><th>Status Setor</th></tr></thead>
                <tbody>{anak.map((a) => (
                  <tr key={a.id}><td>{a.jenis_pajak}</td><td className="num">{rp(a.nominal, false)}</td>
                    <td>{a.setor_id ? <Badge tone="green">disetor {tgl(a.tgl_setor)} · NTPN {a.ntpn_setor || "-"}</Badge> : <Link href="/penatausahaan/pajak" className="badge bg-red-100 text-red-700">belum disetor</Link>}</td></tr>
                ))}</tbody>
              </table>
            )}
          </Card>

          <Card title="Cetak Bukti & Template Nota">
            <div className="grid gap-2">
              {b.jenis === "pengeluaran" ? (
                <>
                  <Link target="_blank" href={`/cetak/kwitansi/${b.id}`} className="btn-outline justify-start"><Receipt size={16} /> Kwitansi (LUNAS)</Link>
                  <Link target="_blank" href={`/cetak/nota/${b.id}`} className="btn-outline justify-start"><FileText size={16} /> Nota / Faktur Pembelian</Link>
                  <Link target="_blank" href={`/cetak/bukti/${b.id}`} className="btn-outline justify-start"><Printer size={16} /> Bukti Pengeluaran Kas</Link>
                  {aset.length > 0 && <Link target="_blank" href={`/cetak/bast/${b.id}`} className="btn-outline justify-start"><PackageCheck size={16} /> Berita Acara Serah Terima</Link>}
                  <Link target="_blank" href={`/cetak/spj/${b.id}`} className="btn-outline justify-start"><ClipboardCheck size={16} /> Lembar Kendali SPJ</Link>
                </>
              ) : (
                <Link target="_blank" href={`/cetak/bukti/${b.id}`} className="btn-outline justify-start"><Printer size={16} /> Bukti Transaksi</Link>
              )}
            </div>
            {canEdit(me) && (
              <form action={hapusTransaksi} className="mt-6 border-t border-slate-100 pt-4">
                <input type="hidden" name="id" value={b.id} />
                <button className="btn-ghost btn-sm text-red-600">Hapus transaksi ini (beserta baris pajaknya)</button>
              </form>
            )}
          </Card>
        </div>

        {b.jenis === "pengeluaran" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title={`Kelengkapan SPJ Fisik — ${st.lengkap}/${st.total}`} action={<Badge tone={st.persen === 100 ? "green" : "red"}>{st.persen}%</Badge>}>
              <form action={simpanSpj} className="space-y-2">
                <input type="hidden" name="id" value={b.id} />
                {st.wajib.map((d) => (
                  <label key={d.key} className="flex items-start gap-2 text-sm">
                    <input type="checkbox" name={`spj_${d.key}`} defaultChecked={!!b.spj?.[d.key]} className="mt-0.5 h-4 w-4 accent-emerald-700" />
                    <span>{d.label}</span>
                  </label>
                ))}
                <label className="flex items-start gap-2 border-t border-slate-100 pt-2 text-sm font-semibold">
                  <input type="checkbox" name="verifikasi" defaultChecked={!!b.spj?._verifikasi} disabled={!canApprove(me)} className="mt-0.5 h-4 w-4 accent-emerald-700" />
                  <span>Diverifikasi Kepala Sekolah {!canApprove(me) && <span className="font-normal text-slate-400">(hanya Kepala Sekolah)</span>}</span>
                </label>
                {canApprove(me) || canEdit(me) ? <button className="btn-primary btn-sm mt-2">Simpan Checklist</button> : null}
                {b.spj?._verifikasi && !canApprove(me) && <input type="hidden" name="verifikasi" value="on" />}
              </form>
            </Card>

            <Card title="Rincian Barang/Jasa (isi nota & BAST)">
              {canEdit(me) ? <RincianEditor action={simpanRincian} id={b.id} awal={rincian} /> : (
                <ul className="text-sm">{rincian.map((r) => <li key={r.id}>{r.uraian} — {Number(r.volume)} {r.satuan} × {rp(r.harga_satuan)}</li>)}</ul>
              )}
              {modal && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  {aset.length === 0 ? (
                    canEdit(me) && <form action={catatAset}><input type="hidden" name="id" value={b.id} /><button className="btn-primary btn-sm"><PackageCheck size={14} /> Catat ke Daftar Aset + Buat BAST</button></form>
                  ) : (
                    <p className="text-sm">Tercatat {aset.length} aset · BAST No. <b>{aset[0].no_bast}</b> · <Link href="/aset" className="text-brand-700 underline">kelola label & foto</Link></p>
                  )}
                </div>
              )}
            </Card>
          </div>
        )}

        {canEdit(me) && b.jenis !== "pajak_pungut" && (
          <Card title="Ubah Data Transaksi">
            <form action={ubahHeader} className="grid gap-3 sm:grid-cols-4">
              <input type="hidden" name="id" value={b.id} />
              <Field label="Tanggal"><input type="date" name="tanggal" defaultValue={isoDate(b.tgl)} className="input" /></Field>
              <Field label="No. Bukti"><input name="no_bukti" defaultValue={b.no_bukti || ""} className="input" /></Field>
              <Field label="Uraian" className="sm:col-span-2"><input name="uraian" defaultValue={b.uraian} className="input" /></Field>
              <Field label="Penerima"><input name="penerima" defaultValue={b.penerima || ""} className="input" /></Field>
              <Field label="NPWP"><input name="penerima_npwp" defaultValue={b.penerima_npwp || ""} className="input" /></Field>
              <Field label="Rekening penerima"><input name="penerima_rekening" defaultValue={b.penerima_rekening || ""} className="input" /></Field>
              <Field label="Alamat"><input name="penerima_alamat" defaultValue={b.penerima_alamat || ""} className="input" /></Field>
              <Field label="Catatan" className="sm:col-span-4"><input name="catatan" defaultValue={b.catatan || ""} className="input" /></Field>
              <div className="sm:col-span-4"><button className="btn-primary btn-sm">Simpan</button> <span className="ml-2 text-xs text-slate-400">Untuk mengubah nominal/pajak, hapus lalu catat ulang agar BKU tetap konsisten.</span></div>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
