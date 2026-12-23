"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Alert, Badge } from "./ui";
import { masukkanKeRkas } from "@/lib/penyusunan-actions";
import { PRIORITAS } from "@/lib/tahapan";

const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");
const TONE = { tinggi: "red", sedang: "yellow", rendah: "slate" };
const nilai = (h) => Math.round(h.item.volume * h.item.harga_satuan);

/** `hasil` sudah urut prioritas; `sisa` = pagu dikurangi RKAS per sumber dana. */
export default function KebutuhanKeRkas({ hasil, sisa, tahunId, terkunci }) {
  const siap = hasil.filter((h) => h.status !== "error");
  // Pilihan awal: dari prioritas tertinggi, selama masih muat di sisa pagu sumber dananya.
  const [pilih, setPilih] = useState(() => {
    const s = Object.fromEntries(sisa.map((x) => [x.id, x.sisa]));
    return new Set(siap.filter((h) => {
      if (nilai(h) > (s[h.item.sumber_dana_id] ?? 0)) return false;
      s[h.item.sumber_dana_id] -= nilai(h);
      return true;
    }).map((h) => h.id));
  });
  const [gagal, setGagal] = useState("");
  const [proses, mulai] = useTransition();
  const terpilih = siap.filter((h) => pilih.has(h.id));
  const setelah = sisa.map((x) => ({ ...x, akhir: x.sisa - terpilih.filter((h) => h.item.sumber_dana_id === x.id).reduce((a, h) => a + nilai(h), 0) }));
  const toggle = (id) => setPilih((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n; });

  function kirim() {
    setGagal("");
    mulai(async () => {
      const r = await masukkanKeRkas(terpilih.map((h) => h.id), tahunId);
      if (r?.gagal) setGagal(r.gagal);
    });
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {hasil.map((h) => {
          const salah = h.status === "error";
          return (
            <li key={h.id}>
              <label className="flex items-start gap-3 p-3">
                <input type="checkbox" disabled={salah || terkunci} checked={!salah && pilih.has(h.id)} onChange={() => toggle(h.id)} className="mt-0.5 h-5 w-5 accent-emerald-700" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium text-slate-900">{h.item.uraian}</span> <Badge tone={TONE[h.prioritas]}>{PRIORITAS[h.prioritas]}</Badge>
                  <span className="block text-xs text-slate-600">{[h.item.kegiatan_uraian, h.item.sumber_nama].filter(Boolean).join(" · ")}</span>
                  {h.error.map((e) => <span key={e} className="block text-xs text-red-700">{e}</span>)}
                  {h.status === "duplikat" ? <span className="block text-xs text-amber-800">Rincian yang sama sudah ada di RKAS; akan dihubungkan, tidak ditambah dua kali</span>
                    : h.peringatan.map((e) => <span key={e} className="block text-xs text-amber-800">{e}</span>)}
                </span>
                <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-slate-900">Rp {fmt(nilai(h))}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {siap.length < hasil.length && <p className="text-sm text-slate-600">{hasil.length - siap.length} kebutuhan belum bisa dimasukkan. Lengkapi datanya di <Link href="/perencanaan/tahapan?langkah=telaah" className="font-semibold text-brand-700 underline">Telaah kebutuhan</Link>; bahan bangunan dan upah tukang lewat <Link href="/perencanaan/kak" className="font-semibold text-brand-700 underline">KAK Perbaikan Bangunan</Link>.</p>}
      <ul className="space-y-1 text-sm tabular-nums">
        {setelah.map((x) => <li key={x.id} className={x.akhir < 0 ? "font-semibold text-red-700" : "text-slate-700"}>{x.nama}: {x.akhir < 0 ? `melebihi pagu Rp ${fmt(-x.akhir)}` : `sisa pagu Rp ${fmt(x.akhir)}`} setelah pilihan ini masuk</li>)}
      </ul>
      {gagal && <Alert tone="red">{gagal}</Alert>}
      {terkunci ? <p className="text-sm text-slate-600">{terkunci}</p>
        : <button type="button" onClick={kirim} disabled={proses || !terpilih.length} className="btn-primary">{proses ? "Memasukkan…" : `Masukkan ${terpilih.length} kebutuhan ke RKAS`}</button>}
    </div>
  );
}
