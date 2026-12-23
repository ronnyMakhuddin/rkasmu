"use client";
import { useState, useTransition } from "react";
import { Alert, Badge } from "./ui";
import { tambahDariAnalisis } from "@/lib/rencana-actions";
import { CAPAIAN } from "@/lib/tahapan";

const NADA = { kurang: "red", sedang: "yellow", baik: "green", nihil: "slate" };

/** Baris rekomendasi (punya id) menjadi kegiatan RKT; baris tanpa rekomendasi hanya bisa menjadi program RKJM. */
export default function AnalisisRapor({ baris, tahunId }) {
  const [pilih, setPilih] = useState([]);
  const [cari, setCari] = useState("");
  const [pesan, setPesan] = useState(null);
  const [proses, mulai] = useTransition();
  const kunci = (b) => b.id || b.kode;
  const kata = cari.trim().toLowerCase();
  const tampil = baris.filter((b) => !kata || `${b.kode} ${b.indikator} ${b.akar} ${b.benahi}`.toLowerCase().includes(kata));
  const terpilih = baris.filter((b) => !b.sudah && pilih.includes(kunci(b)));

  const kirim = () => mulai(async () => {
    try {
      const r = await tambahDariAnalisis(terpilih.filter((b) => b.id).map((b) => b.id), terpilih.filter((b) => !b.id).map((b) => b.kode), tahunId);
      setPesan(r);
      if (!r.gagal) setPilih([]);
    } catch { setPesan({ gagal: "Gagal menyimpan. Periksa koneksi lalu coba lagi." }); }
  });

  return (
    <div className="space-y-4">
      <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari indikator atau akar masalah" aria-label="Cari indikator atau akar masalah" className="input sm:max-w-sm" />
      <ul className="divide-y divide-slate-100 border-y border-slate-100">
        {tampil.map((b) => (
          <li key={kunci(b)}>
            <label className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 py-3 text-sm md:grid-cols-[auto_14rem_14rem_1fr_6rem]">
              <input type="checkbox" disabled={b.sudah} checked={b.sudah || pilih.includes(kunci(b))} onChange={(e) => setPilih((p) => (e.target.checked ? [...p, kunci(b)] : p.filter((x) => x !== kunci(b))))} className="mt-0.5 h-5 w-5 accent-emerald-700" />
              <span><span className="font-medium text-slate-900">{b.kode} {b.indikator}</span><span className="mt-1 flex items-center gap-2 text-xs tabular-nums text-slate-600"><Badge tone={NADA[b.capaian]}>{CAPAIAN[b.capaian] || "-"}</Badge>{b.skor && `Skor ${b.skor}`}</span></span>
              <span className="col-start-2 text-slate-700 md:col-start-auto">{b.akar || "-"}</span>
              <span className="col-start-2 text-slate-700 md:col-start-auto">{b.id ? b.benahi : "Rapor tidak memberi rekomendasi untuk indikator ini. Masukkan ke RKJM, lalu tulis kegiatannya sendiri di RKT."}</span>
              <span className="col-start-2 md:col-start-auto md:text-right">{b.sudah && <Badge tone="green">{b.id ? "Ada di RKT" : "Ada di RKJM"}</Badge>}</span>
            </label>
          </li>
        ))}
      </ul>
      {tampil.length === 0 && <p className="text-sm text-slate-600">Tidak ada yang cocok.</p>}
      <div className="sticky bottom-0 -mx-5 -mb-5 rounded-b-xl border-t border-slate-200 space-y-3 bg-white px-5 py-3">
        {pesan?.gagal && <Alert tone="red">{pesan.gagal}</Alert>}
        {pesan && !pesan.gagal && <Alert tone="green">{[pesan.program && `${pesan.program} program ditambahkan ke RKJM`, pesan.kegiatan && `${pesan.kegiatan} kegiatan ditambahkan ke RKT`].filter(Boolean).join(" dan ")}.</Alert>}
        <button type="button" disabled={!terpilih.length || proses} onClick={kirim} className="btn-primary">{proses ? "Menambahkan…" : `Tambahkan ${terpilih.length || ""} ke RKJM & RKT`}</button>
      </div>
    </div>
  );
}
