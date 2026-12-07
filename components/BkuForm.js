"use client";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");
const JENIS = [
  ["pengeluaran", "Belanja / Pengeluaran"],
  ["penerimaan", "Penerimaan Dana"],
  ["tarik_tunai", "Penarikan Tunai (Bank → Kas Tunai)"],
  ["setor_tunai", "Setor Tunai (Kas Tunai → Bank)"],
  ["bunga", "Bunga / Jasa Giro Bank"],
  ["biaya_bank", "Biaya Admin / Pajak Bunga Bank"],
];

export default function BkuForm({ action, rkas, sumber, rekening, ppnPersen = 11, jenisAwal = "pengeluaran", today, saldo, batasTunai }) {
  const [jenis, setJenis] = useState(jenisAwal);
  const [itemId, setItemId] = useState("");
  const [media, setMedia] = useState("bank");
  const [nominal, setNominal] = useState(0);
  const [uraian, setUraian] = useState("");
  const [pajak, setPajak] = useState({ ppn: 0, pph21: 0, pph22: 0, pph23: 0, pph4: 0 });
  const [rincian, setRincian] = useState([]);
  const item = useMemo(() => rkas.find((r) => String(r.id) === String(itemId)), [rkas, itemId]);
  const rek = useMemo(() => rekening.find((r) => r.kode === item?.rekening_kode), [rekening, item]);

  const totalRincian = rincian.reduce((a, b) => a + Number(b.volume || 0) * Number(b.harga_satuan || 0), 0);
  const setP = (k, v) => setPajak((p) => ({ ...p, [k]: Math.round(Number(v || 0)) }));
  const dpp = Math.round((nominal * 100) / (100 + Number(ppnPersen)));
  const totalPajak = Object.values(pajak).reduce((a, b) => a + Number(b || 0), 0);

  function pilihItem(id) {
    setItemId(id);
    const it = rkas.find((r) => String(r.id) === String(id));
    if (it) {
      setUraian(`${it.uraian}`);
      if (!nominal) setNominal(Math.max(0, Math.round(Number(it.sisa))));
      if (rincian.length === 0) setRincian([{ uraian: it.uraian, volume: Number(it.volume), satuan: it.satuan || "", harga_satuan: Number(it.harga_satuan) }]);
    }
  }

  const tunaiSetelah = jenis === "tarik_tunai" ? saldo.tunai + nominal : saldo.tunai;
  const sisa = item ? Number(item.sisa) : null;

  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="sm:col-span-2"><span className="label">Jenis Transaksi</span>
          <select name="jenis" value={jenis} onChange={(e) => setJenis(e.target.value)} className="input">
            {JENIS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label><span className="label">Tanggal (sesuai bukti riil)</span><input name="tanggal" type="date" required defaultValue={today} className="input" /></label>
        <label><span className="label">No. Bukti</span><input name="no_bukti" placeholder="otomatis bila kosong" className="input" /></label>
      </div>

      {jenis === "pengeluaran" && (
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="sm:col-span-4"><span className="label">Rincian RKAS yang dibelanjakan</span>
            <select name="rkas_item_id" required value={itemId} onChange={(e) => pilihItem(e.target.value)} className="input">
              <option value="">— pilih item RKAS —</option>
              {rkas.map((r) => (
                <option key={r.id} value={r.id} disabled={Number(r.sisa) <= 0}>
                  [{r.komponen}] {r.uraian} — sisa Rp {fmt(r.sisa)} ({r.rekening_kode})
                </option>
              ))}
            </select>
          </label>
          {item && (
            <p className="sm:col-span-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Kegiatan {item.kegiatan_kode} {item.kegiatan_uraian} · Rekening {item.rekening_kode} {rek?.nama} · Blok {rek?.blok} · Anggaran Rp {fmt(item.jumlah)} · Sisa Rp {fmt(item.sisa)}
            </p>
          )}
        </div>
      )}

      {jenis === "penerimaan" && (
        <label className="block"><span className="label">Sumber Dana</span>
          <select name="sumber_dana_id" required className="input">
            {sumber.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="sm:col-span-2"><span className="label">Uraian</span>
          <input name="uraian" value={uraian} onChange={(e) => setUraian(e.target.value)} placeholder={jenis === "penerimaan" ? "Terima dana BOSP Reguler Tahap I" : ""} required className="input" />
        </label>
        {["pengeluaran", "penerimaan"].includes(jenis) && (
          <label><span className="label">Media</span>
            <select name="media" value={media} onChange={(e) => setMedia(e.target.value)} className="input">
              <option value="bank">Non-tunai (Bank)</option>
              <option value="tunai">Tunai</option>
            </select>
          </label>
        )}
        <label><span className="label">{jenis === "pengeluaran" ? "Nominal Bruto (Rp)" : "Nominal (Rp)"}</span>
          <input name="nominal" type="number" min="1" required value={nominal || ""} onChange={(e) => setNominal(Number(e.target.value))} className="input" />
          {sisa !== null && nominal > sisa && <span className="mt-1 block text-[11px] text-red-600">Melebihi sisa anggaran (Rp {fmt(sisa)})</span>}
        </label>
      </div>

      {jenis === "tarik_tunai" && tunaiSetelah > batasTunai && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Saldo kas tunai setelah penarikan Rp {fmt(tunaiSetelah)} melebihi batas Rp {fmt(batasTunai)}. Penarikan akan ditolak.</p>
      )}
      {jenis === "pengeluaran" && media === "tunai" && nominal > saldo.tunai && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Saldo kas tunai saat ini Rp {fmt(saldo.tunai)}. Prioritaskan pembayaran non-tunai langsung ke rekening penerima.</p>
      )}

      {jenis === "pengeluaran" && (
        <>
          <fieldset className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-4">
            <legend className="px-1 text-xs font-bold uppercase text-slate-500">Penerima / Toko / Penyedia</legend>
            <label className="sm:col-span-2"><span className="label">Nama penerima</span><input name="penerima" className="input" /></label>
            <label><span className="label">NPWP</span><input name="penerima_npwp" className="input" /></label>
            <label><span className="label">No. Rekening penerima</span><input name="penerima_rekening" className="input" /></label>
            <label className="sm:col-span-4"><span className="label">Alamat</span><input name="penerima_alamat" className="input" /></label>
          </fieldset>

          <fieldset className="rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-xs font-bold uppercase text-slate-500">Pajak dipungut / dipotong</legend>
            <div className="grid gap-3 sm:grid-cols-5">
              {[["ppn", "PPN"], ["pph21", "PPh 21"], ["pph22", "PPh 22"], ["pph23", "PPh 23"], ["pph4", "PPh 4(2)"]].map(([k, l]) => (
                <label key={k}><span className="label">{l}</span><input name={k} type="number" min="0" value={pajak[k] || ""} onChange={(e) => setP(k, e.target.value)} className="input" /></label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <button type="button" className="btn-outline btn-sm" onClick={() => setP("ppn", nominal - dpp)}>PPN {ppnPersen}% (harga termasuk PPN)</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setP("pph22", dpp * 0.015)}>PPh 22 1,5% × DPP</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setP("pph23", (rek?.blok === "BBJ" ? dpp : nominal) * 0.02)}>PPh 23 2% (jasa)</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setP("pph21", nominal * 0.05)}>PPh 21 5% (honor, ber-NPWP)</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPajak({ ppn: 0, pph21: 0, pph22: 0, pph23: 0, pph4: 0 })}>Nolkan</button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Belanja lewat SIPLah: PPN dipungut oleh marketplace, jangan dicatat ganda di BKU. Rekening ini {rek?.ppn ? "dapat dikenai PPN" : "umumnya tidak dikenai PPN"}{rek?.pph4 ? " dan PPh 4(2)" : ""}.
              Total pajak Rp {fmt(totalPajak)} · Dibayar ke penerima (neto) Rp {fmt(nominal - totalPajak)}.
            </p>
          </fieldset>

          <fieldset className="rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-xs font-bold uppercase text-slate-500">Rincian barang/jasa (untuk nota, kwitansi & BAST)</legend>
            <div className="space-y-2">
              {rincian.map((r, i) => (
                <div key={i} className="grid grid-cols-12 gap-2">
                  <input name="r_uraian" value={r.uraian} onChange={(e) => setRincian((x) => x.map((y, j) => (j === i ? { ...y, uraian: e.target.value } : y)))} placeholder="Uraian" className="input col-span-12 sm:col-span-5" />
                  <input name="r_volume" type="number" step="any" value={r.volume} onChange={(e) => setRincian((x) => x.map((y, j) => (j === i ? { ...y, volume: e.target.value } : y)))} className="input col-span-3 sm:col-span-2" />
                  <input name="r_satuan" value={r.satuan} onChange={(e) => setRincian((x) => x.map((y, j) => (j === i ? { ...y, satuan: e.target.value } : y)))} placeholder="Satuan" className="input col-span-3 sm:col-span-2" />
                  <input name="r_harga" type="number" value={r.harga_satuan} onChange={(e) => setRincian((x) => x.map((y, j) => (j === i ? { ...y, harga_satuan: e.target.value } : y)))} className="input col-span-5 sm:col-span-2" />
                  <button type="button" onClick={() => setRincian((x) => x.filter((_, j) => j !== i))} className="btn-ghost col-span-1 text-red-600"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <button type="button" onClick={() => setRincian((x) => [...x, { uraian: "", volume: 1, satuan: "", harga_satuan: 0 }])} className="btn-outline btn-sm"><Plus size={14} /> Tambah baris</button>
              <span className={`text-xs ${rincian.length && Math.round(totalRincian) !== Math.round(nominal) ? "text-amber-600" : "text-slate-500"}`}>Total rincian Rp {fmt(totalRincian)}{rincian.length && Math.round(totalRincian) !== Math.round(nominal) ? " (berbeda dengan nominal)" : ""}</span>
            </div>
          </fieldset>
        </>
      )}

      <label className="block"><span className="label">Catatan</span><input name="catatan" className="input" /></label>
      <button className="btn-primary">Simpan ke BKU</button>
    </form>
  );
}
