"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Upload } from "lucide-react";
import { Badge, Card } from "./ui";
import { Hapus } from "./formulir";
import { hapusRiwayat, simpanRiwayat } from "@/lib/penyusunan-actions";

/** Rapor tahun lain untuk tren. Beberapa file dikirim satu per satu supaya batas ukuran kiriman tidak terlampaui. */
export default function RiwayatRapor({ tahunId, riwayat, dipakai }) {
  const input = useRef(null);
  const [hasil, setHasil] = useState([]);
  const [proses, mulai] = useTransition();

  function pilih(e) {
    const files = [...e.target.files];
    if (!files.length) return;
    setHasil([]);
    mulai(async () => {
      for (const f of files) {
        let r;
        if (f.size > 4 * 1024 * 1024) r = { gagal: "Ukuran file maksimal 4 MB." };
        else {
          const fd = new FormData();
          fd.set("tahun_id", tahunId); fd.set("file", f);
          try { r = await simpanRiwayat(fd); } catch { r = { gagal: "Gagal menyimpan. Periksa koneksi lalu coba lagi." }; }
        }
        setHasil((x) => [...x, { nama: f.name, ...r }]);
      }
    });
  }

  return (
    <Card title="Rapor tahun sebelumnya">
      <p className="mb-3 text-sm text-slate-600">Dipakai untuk melihat tren di <Link href="/perencanaan/analisis?tab=indikator" className="font-semibold text-brand-700 underline">Hasil Analisis</Link> dan saran target RKJM. Dasar perencanaan tidak berubah. Beberapa file bisa dipilih sekaligus.</p>
      <label className={`btn-outline cursor-pointer focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2 ${proses ? "pointer-events-none opacity-60" : ""}`}>
        <Upload size={16} /> {proses ? "Menyimpan…" : "Pilih file rapor (.xlsx)"}
        <input ref={input} type="file" accept=".xlsx" multiple disabled={proses} onClick={() => { if (input.current) input.current.value = ""; }} onChange={pilih} className="sr-only" />
      </label>
      <ul aria-live="polite" className="mt-3 space-y-1 text-sm empty:hidden">
        {hasil.map((h, i) => <li key={i} className={`break-words ${h.lewati ? "text-slate-700" : h.gagal ? "text-red-700" : "text-emerald-700"}`}>{h.gagal ? `${h.nama}: ${h.gagal}` : `Rapor ${h.tahun} tersimpan, ${h.jumlah} indikator dan subindikator.`}</li>)}
      </ul>
      {riwayat.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {riwayat.map((r) => (
            <li key={r.tahun} className="flex items-center gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1"><span className="font-medium text-slate-900">Rapor {r.tahun}</span><span className="block break-words text-xs text-slate-600">{r.nama}</span></span>
              {r.tahun === dipakai ? <Badge tone="green">Dasar perencanaan</Badge> : <Hapus apa={`rapor ${r.tahun}`} onClick={() => mulai(() => hapusRiwayat(r.tahun))} />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
