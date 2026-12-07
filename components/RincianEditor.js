"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

export default function RincianEditor({ action, id, awal }) {
  const [rows, setRows] = useState(awal.length ? awal.map((r) => ({ ...r, volume: Number(r.volume), harga_satuan: Number(r.harga_satuan) })) : [{ uraian: "", volume: 1, satuan: "", harga_satuan: 0 }]);
  const up = (i, k, v) => setRows((x) => x.map((y, j) => (j === i ? { ...y, [k]: v } : y)));
  const total = rows.reduce((a, b) => a + Number(b.volume || 0) * Number(b.harga_satuan || 0), 0);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-12 gap-2">
          <input name="r_uraian" value={r.uraian} onChange={(e) => up(i, "uraian", e.target.value)} placeholder="Uraian" className="input col-span-12 sm:col-span-5" />
          <input name="r_volume" type="number" step="any" value={r.volume} onChange={(e) => up(i, "volume", e.target.value)} className="input col-span-3 sm:col-span-2" />
          <input name="r_satuan" value={r.satuan || ""} onChange={(e) => up(i, "satuan", e.target.value)} placeholder="Satuan" className="input col-span-3 sm:col-span-2" />
          <input name="r_harga" type="number" value={r.harga_satuan} onChange={(e) => up(i, "harga_satuan", e.target.value)} className="input col-span-5 sm:col-span-2" />
          <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="btn-ghost col-span-1 text-red-600"><Trash2 size={16} /></button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex gap-2">
          <button type="button" onClick={() => setRows((x) => [...x, { uraian: "", volume: 1, satuan: "", harga_satuan: 0 }])} className="btn-outline btn-sm"><Plus size={14} /> Baris</button>
          <button className="btn-primary btn-sm">Simpan Rincian</button>
        </div>
        <span className="text-xs text-slate-500">Total Rp {Math.round(total).toLocaleString("id-ID")}</span>
      </div>
    </form>
  );
}
