"use client";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");

/** Pencarian referensi barang/jasa ARKAS; `rek` membatasi hasil ke satu rekening. */
export default function CariBarang({ rek = "", onPilih }) {
  const [term, setTerm] = useState("");
  const [hasil, setHasil] = useState(null);
  const aktif = term.trim().length >= 3;

  useEffect(() => {
    if (!aktif) return;
    const batal = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/barang?q=${encodeURIComponent(term)}${rek ? `&rek=${rek}` : ""}`, { signal: batal.signal });
        setHasil(r.ok ? await r.json() : []);
      } catch { if (!batal.signal.aborted) setHasil([]); }
    }, 300);
    return () => { clearTimeout(timer); batal.abort(); };
  }, [term, rek, aktif]);

  return (
    <div className="relative">
      <Search size={16} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
      <input value={term} onChange={(e) => { setTerm(e.target.value); setHasil(null); }} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder="ketik min. 3 huruf, mis. kertas hvs a4" aria-label="Cari barang atau jasa" className="input pl-9" />
      {aktif && (
        <div className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {hasil === null && <p className="px-3 py-2 text-xs text-slate-500">Mencari…</p>}
          {hasil?.length === 0 && <p className="px-3 py-2 text-xs text-slate-500">Tidak ditemukan. Coba kata lain, atau isi rekening dan harga sendiri.</p>}
          {hasil?.map((b) => (
            <button type="button" key={b.id} disabled={!!b.larangan} onClick={() => { onPilih(b); setTerm(""); setHasil(null); }} className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-brand-50 disabled:opacity-60">
              <span className="font-medium text-slate-900">{b.nama}</span>{b.larangan && <span className="ml-2 rounded bg-red-100 px-1.5 text-[11px] font-semibold text-red-700">tidak boleh dianggarkan</span>}
              <span className="block text-xs text-slate-500">{b.rekening_nama} · maks Rp {fmt(b.harga_maks)}/{b.satuan}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
