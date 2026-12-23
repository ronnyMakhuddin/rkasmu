"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Upload } from "lucide-react";
import { Alert, Card } from "./ui";
import { periksaRapor, unggahRapor } from "@/lib/penyusunan-actions";

export default function UnggahRapor({ tahunId, terisi, dipakai }) {
  const input = useRef(null);
  const [pratinjau, setPratinjau] = useState(null); // { file, ...isi } menunggu disimpan
  const [pesan, setPesan] = useState(null);
  const [proses, mulai] = useTransition();
  const kirim = (aksi, f) => { const fd = new FormData(); fd.set("tahun_id", tahunId); fd.set("file", f); return aksi(fd); };

  function pilih(e) {
    const file = e.target.files[0];
    if (!file) return;
    setPratinjau(null); setPesan(null);
    if (file.size > 4 * 1024 * 1024) { setPesan({ gagal: "Ukuran file maksimal 4 MB." }); return; }
    mulai(async () => {
      try {
        const r = await kirim(periksaRapor, file);
        if (r.gagal) setPesan(r); else setPratinjau({ file, ...r });
      } catch { setPesan({ gagal: "File gagal dibaca. Periksa koneksi lalu coba lagi." }); }
    });
  }
  const simpan = () => mulai(async () => {
    try {
      const r = await kirim(unggahRapor, pratinjau.file);
      setPesan(r);
      if (!r.gagal) setPratinjau(null);
    } catch { setPesan({ gagal: "Gagal menyimpan. Periksa koneksi lalu coba lagi." }); }
  });

  return (
    <>
      <Card title="Unggah Rapor Pendidikan">
        <p className="mb-3 text-sm text-slate-600">Pakai file Excel dari menu Unduh di Rapor Pendidikan. Isinya ditampilkan dulu sebelum disimpan. Bila rapor terbaru belum keluar, pakai yang terakhir terbit.</p>
        <label className={`${pratinjau ? "btn-outline" : "btn-primary"} cursor-pointer focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2 ${proses ? "pointer-events-none opacity-60" : ""}`}>
          <Upload size={16} /> {proses && !pratinjau ? "Membaca rapor…" : pratinjau ? "Pilih file lain" : "Pilih file Excel (.xlsx)"}
          <input ref={input} type="file" accept=".xlsx" disabled={proses} onClick={() => { if (input.current) input.current.value = ""; }} onChange={pilih} className="sr-only" />
        </label>
        {pesan?.gagal && <div className="mt-3"><Alert tone="red">{pesan.gagal}</Alert></div>}
        {pesan?.ok && <div className="mt-3"><Alert tone="green">Rapor tersimpan. Lanjutkan ke <Link href="/perencanaan/analisis" className="font-semibold underline">Hasil Analisis</Link> untuk memilih prioritas.</Alert></div>}
      </Card>
      {pratinjau && (
        <Card title="Pratinjau, belum disimpan">
          <p className="break-words text-sm font-semibold text-slate-900">{pratinjau.judul || pratinjau.file.name}</p>
          <p className="mt-1 text-sm tabular-nums text-slate-600">Rapor {pratinjau.tahun_rapor} · {pratinjau.indikator} indikator · {pratinjau.sub} subindikator · {pratinjau.rekomendasi} rekomendasi · {pratinjau.prioritas.length} prioritas</p>
          {Number(pratinjau.tahun_rapor) < dipakai && <div className="mt-3"><Alert tone="red" title={`Rapor ini lebih lama dari rapor ${dipakai} yang sedang dipakai`}>Bila hanya untuk membandingkan tren, batalkan lalu unggah di bagian Rapor tahun sebelumnya.</Alert></div>}
          {terisi && <div className="mt-3"><Alert tone="yellow">Menyimpan akan mengganti capaian, akar masalah, dan rencana benahi rapor yang sekarang. RKJM dan RKT yang sudah disusun tidak berubah.</Alert></div>}
          <div className="mt-3 max-h-96 overflow-auto">
            <table className="tbl">
              <thead><tr><th>Prioritas dari rapor</th><th className="num">Skor</th><th>Akar masalah</th></tr></thead>
              <tbody>{pratinjau.prioritas.map((r) => <tr key={r.id}><td className="text-slate-900">{r.indikator}</td><td className="num">{r.skor || "-"}</td><td>{r.akar}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" disabled={proses} onClick={simpan} className="btn-primary">{proses ? "Menyimpan…" : "Simpan data"}</button>
            <button type="button" disabled={proses} onClick={() => setPratinjau(null)} className="btn-ghost">Batal</button>
          </div>
        </Card>
      )}
    </>
  );
}
