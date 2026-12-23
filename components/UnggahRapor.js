"use client";
import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { Alert, Card } from "./ui";
import { unggahRapor } from "@/lib/penyusunan-actions";

export default function UnggahRapor({ tahunId, terisi }) {
  const input = useRef(null);
  const [file, setFile] = useState(null); // menunggu persetujuan mengganti isi lama
  const [pesan, setPesan] = useState(null);
  const [proses, mulai] = useTransition();

  function kirim(f) {
    setFile(null); setPesan(null);
    mulai(async () => {
      try {
        const fd = new FormData();
        fd.set("tahun_id", tahunId); fd.set("file", f);
        const r = await unggahRapor(fd);
        setPesan(r?.gagal ? { gagal: r.gagal } : { ok: true });
      } catch { setPesan({ gagal: "Gagal mengunggah. Pastikan file di bawah 4 MB dan koneksi lancar, lalu coba lagi." }); }
    });
  }
  function pilih(e) {
    const f = e.target.files[0];
    if (!f) return;
    if (terisi) { setPesan(null); setFile(f); } else kirim(f);
  }
  const reset = () => { if (input.current) input.current.value = ""; };

  return (
    <Card title="Unggah Rapor Pendidikan">
      <p className="mb-3 text-sm text-slate-600">Pakai file Excel dari menu Unduh di Rapor Pendidikan. Capaian, akar masalah, rencana benahi, dan saran kegiatan ARKAS terisi otomatis. Bila rapor terbaru belum keluar, pakai yang terakhir terbit.</p>
      <label className={`btn-primary cursor-pointer focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2 ${proses ? "pointer-events-none opacity-60" : ""}`}>
        <Upload size={16} /> {proses ? "Membaca rapor…" : "Pilih file Excel (.xlsx)"}
        <input ref={input} type="file" accept=".xlsx" disabled={proses} onClick={reset} onChange={pilih} className="sr-only" />
      </label>
      {file && (
        <div className="mt-3"><Alert tone="yellow" title="Ganti isi tinjauan yang sudah ada?">
          <p>Capaian, akar masalah, dan rencana benahi di bawah akan diganti dengan isi {file.name}. Tanggal dan catatan yang sudah disimpan tetap.</p>
          <div className="mt-2 flex gap-2"><button type="button" onClick={() => kirim(file)} className="btn-primary btn-sm">Ya, ganti</button><button type="button" onClick={() => setFile(null)} className="btn-ghost btn-sm">Batal</button></div>
        </Alert></div>
      )}
      {pesan?.gagal && <div className="mt-3"><Alert tone="red">{pesan.gagal}</Alert></div>}
      {pesan?.ok && <div className="mt-3"><Alert tone="green">Rapor terbaca dan tersimpan. Periksa hasilnya di bawah dan isi tanggal tinjauannya.</Alert></div>}
    </Card>
  );
}
