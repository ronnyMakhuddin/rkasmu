"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");

export default function RkasForm({ action, kegiatan, rekening, sumber, item, tahapDefault = 1 }) {
  const [keg, setKeg] = useState(item?.kegiatan_kode || "");
  const [rek, setRek] = useState(item?.rekening_kode || "");
  const [barangId, setBarangId] = useState(item?.barang_id || "");
  const [uraian, setUraian] = useState(item?.uraian || "");
  const [satuan, setSatuan] = useState(item?.satuan || "");
  const [maks, setMaks] = useState(Number(item?.harga_maks || 0));
  const [vol, setVol] = useState(item ? Number(item.volume) : 1);
  const [harga, setHarga] = useState(item ? Number(item.harga_satuan) : 0);
  const [term, setTerm] = useState("");
  const [hasil, setHasil] = useState([]);
  const [cari, setCari] = useState(false);
  const timer = useRef();

  const grouped = useMemo(() => {
    const g = {};
    for (const k of kegiatan) (g[k.sub_program] ||= []).push(k);
    return g;
  }, [kegiatan]);
  const rekGroup = useMemo(() => {
    const g = {};
    for (const r of rekening) (g[r.blok] ||= []).push(r);
    return g;
  }, [rekening]);

  useEffect(() => {
    clearTimeout(timer.current);
    if (term.trim().length < 3) { setHasil([]); return; }
    timer.current = setTimeout(async () => {
      setCari(true);
      const r = await fetch(`/api/barang?q=${encodeURIComponent(term)}${rek ? `&rek=${rek}` : ""}`);
      setHasil(r.ok ? await r.json() : []);
      setCari(false);
    }, 300);
  }, [term, rek]);

  function pilih(b) {
    setBarangId(b.id); setUraian(b.nama); setSatuan(b.satuan || ""); setMaks(Number(b.harga_maks || 0));
    setRek(b.kode_rekening); if (!harga || harga > b.harga_maks) setHarga(Number(b.harga_maks || 0));
    setHasil([]); setTerm("");
  }

  const jumlah = vol * harga;
  const lewat = maks > 0 && harga > maks;

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-6">
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="barang_id" value={barangId} />
      <input type="hidden" name="harga_maks" value={maks} />

      <label className="sm:col-span-6"><span className="label">Kegiatan (Kode ARKAS)</span>
        <select name="kegiatan_kode" required value={keg} onChange={(e) => setKeg(e.target.value)} className="input">
          <option value="">— pilih kegiatan —</option>
          {Object.entries(grouped).map(([g, ks]) => (
            <optgroup key={g} label={g}>{ks.map((k) => <option key={k.kode} value={k.kode}>{k.kode} {k.uraian}</option>)}</optgroup>
          ))}
        </select>
      </label>

      <div className="relative sm:col-span-6">
        <span className="label">Cari Barang/Jasa dari Referensi HPS ARKAS (opsional)</span>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="ketik min. 3 huruf, mis. kertas hvs a4" className="input pl-9" />
        </div>
        {(hasil.length > 0 || cari) && (
          <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
            {cari && <p className="px-3 py-2 text-xs text-slate-400">Mencari…</p>}
            {hasil.map((b) => (
              <button type="button" key={b.id} onClick={() => pilih(b)} className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-brand-50">
                <span className="font-medium text-slate-900">{b.nama}</span>{b.larangan && <span className="ml-2 rounded bg-red-100 px-1.5 text-[11px] font-semibold text-red-700">tidak boleh dianggarkan</span>}
                <span className="mt-0.5 block text-xs text-slate-500">{b.kode_rekening} · {b.rekening_nama} · maks Rp {fmt(b.harga_maks)}/{b.satuan}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="sm:col-span-6 text-[11px] text-slate-500">Tidak boleh dianggarkan: cetak sampul raport, cetak sampul ijazah, cetak ijazah, cetak kalender. Perbaikan bangunan (bahan bangunan & upah tukang) lewat menu KAK Perbaikan Bangunan.</p>
      <label className="sm:col-span-6"><span className="label">Rekening Belanja</span>
        <select name="rekening_kode" required value={rek} onChange={(e) => setRek(e.target.value)} className="input">
          <option value="">— pilih rekening —</option>
          {Object.entries(rekGroup).map(([g, rs]) => (
            <optgroup key={g} label={g}>{rs.map((r) => <option key={r.kode} value={r.kode}>{r.kode} {r.nama}</option>)}</optgroup>
          ))}
        </select>
      </label>

      <label className="sm:col-span-4"><span className="label">Uraian Belanja</span>
        <input name="uraian" required value={uraian} onChange={(e) => setUraian(e.target.value)} className="input" />
      </label>
      <label className="sm:col-span-2"><span className="label">Spesifikasi</span>
        <input name="spesifikasi" defaultValue={item?.spesifikasi || ""} className="input" />
      </label>

      <label><span className="label">Volume</span><input name="volume" type="number" step="any" min="0" value={vol} onChange={(e) => setVol(Number(e.target.value))} className="input" /></label>
      <label><span className="label">Satuan</span><input name="satuan" value={satuan} onChange={(e) => setSatuan(e.target.value)} className="input" /></label>
      <label className="sm:col-span-2"><span className="label">Harga Satuan (Rp)</span>
        <input name="harga_satuan" type="number" min="0" value={harga} onChange={(e) => setHarga(Number(e.target.value))} className={`input ${lewat ? "border-red-400" : ""}`} />
        {maks > 0 && <span className={`mt-1 block text-[11px] ${lewat ? "text-red-600" : "text-slate-400"}`}>Harga maksimal referensi: Rp {fmt(maks)}</span>}
      </label>
      <div className="sm:col-span-2"><span className="label">Jumlah</span><p className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold tabular-nums text-slate-900">Rp {fmt(jumlah)}</p></div>

      <label className="sm:col-span-2"><span className="label">Sumber Dana</span>
        <select name="sumber_dana_id" defaultValue={item?.sumber_dana_id || sumber[0]?.id || ""} className="input" required>
          {sumber.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
        </select>
      </label>
      <label><span className="label">Tahap</span>
        <select name="tahap" defaultValue={item?.tahap || tahapDefault} className="input"><option value="1">Tahap I</option><option value="2">Tahap II</option></select>
      </label>
      <label><span className="label">Bulan Rencana</span>
        <select name="bulan" defaultValue={item?.bulan || 1} className="input">
          {["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"].map((b, i) => <option key={i} value={i + 1}>{b}</option>)}
        </select>
      </label>
      <label className="flex items-end gap-2 pb-2 sm:col-span-2 text-sm">
        <input type="checkbox" name="is_buku" defaultChecked={item?.is_buku} className="h-4 w-4 accent-emerald-700" /> Pengadaan buku (hitung 10% perpustakaan)
      </label>
      <label className="sm:col-span-6"><span className="label">Keterangan</span><input name="keterangan" defaultValue={item?.keterangan || ""} className="input" /></label>
      <div className="sm:col-span-6 flex gap-2">
        <button className="btn-primary">{item ? "Simpan Perubahan" : "Tambah ke RKAS"}</button>
        {item && <a href="/perencanaan/rkas" className="btn-outline">Batal</a>}
      </div>
    </form>
  );
}
