"use client";
import { useRef, useState, useTransition } from "react";
import { FileText, Upload } from "lucide-react";
import { Alert } from "./ui";
import { unggahBerkas, hapusBerkas } from "@/lib/penyusunan-actions";
import { JENIS_BERKAS } from "@/lib/tahapan";

const SISI = 1800;

/** Foto kamera HP (sering di atas 4 MB) diperkecil di perangkat sebelum diunggah. */
async function perkecil(f) {
  if (!f.type.startsWith("image/") || f.size < 600 * 1024) return f;
  try {
    const bmp = await createImageBitmap(f);
    const skala = Math.min(1, SISI / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
    return b && b.size < f.size ? new File([b], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}

function Berkas({ b }) {
  const [yakin, setYakin] = useState(false);
  const [proses, mulai] = useTransition();
  const gambar = b.mime.startsWith("image/");
  return (
    <li className="overflow-hidden rounded-lg border border-slate-200">
      <a href={`/api/penyusunan/${b.id}`} target="_blank" className="block bg-slate-100">
        {gambar ? <img src={`/api/penyusunan/${b.id}`} alt={b.keterangan || b.nama} loading="lazy" className="h-40 w-full object-cover" /> : <span className="grid h-40 place-items-center text-slate-500"><FileText size={36} /></span>}
      </a>
      <div className="space-y-1 p-3 text-sm">
        <p className="break-words font-medium text-slate-900">{b.keterangan || b.nama}</p>
        {b.jenis !== "foto" && <p className="text-xs text-slate-600">{JENIS_BERKAS[b.jenis]}</p>}
        {yakin ? (
          <div className="flex gap-2">
            <button type="button" disabled={proses} onClick={() => mulai(() => hapusBerkas(b.id))} className="btn-danger btn-sm">{proses ? "Menghapus…" : "Ya, hapus"}</button>
            <button type="button" onClick={() => setYakin(false)} className="btn-ghost btn-sm">Batal</button>
          </div>
        ) : <button type="button" onClick={() => setYakin(true)} className="btn-ghost btn-sm -ml-2.5 text-red-600">Hapus</button>}
      </div>
    </li>
  );
}

export default function BerkasTahapan({ tahunId, jenis, berkas }) {
  const input = useRef(null);
  const [pilih, setPilih] = useState(jenis[0]);
  const [ket, setKet] = useState("");
  const [status, setStatus] = useState("");
  const [gagal, setGagal] = useState([]);
  const foto = pilih === "foto";
  const tampil = berkas.filter((b) => jenis.includes(b.jenis));

  async function unggah(e) {
    const files = [...e.target.files];
    if (!files.length) return;
    const salah = [];
    setGagal([]);
    // Satu per satu: batas ukuran kiriman berlaku untuk tiap berkas, bukan keseluruhan.
    for (const [i, f] of files.entries()) {
      setStatus(`Mengunggah ${i + 1} dari ${files.length}…`);
      try {
        const kecil = await perkecil(f);
        if (kecil.size > 4 * 1024 * 1024) { salah.push(`${f.name}: ukuran file maksimal 4 MB.`); continue; }
        const fd = new FormData();
        fd.set("tahun_id", tahunId); fd.set("jenis", pilih); fd.set("keterangan", ket); fd.set("file", kecil);
        const r = await unggahBerkas(fd);
        if (r?.gagal) salah.push(`${f.name}: ${r.gagal}`);
      } catch { salah.push(`${f.name}: gagal diunggah. Periksa koneksi lalu coba lagi.`); }
    }
    setGagal(salah); setStatus("");
    if (!salah.length) setKet("");
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {jenis.length > 1 && (
          <label><span className="label">Jenis berkas</span>
            <select value={pilih} onChange={(e) => setPilih(e.target.value)} className="input">{jenis.map((j) => <option key={j} value={j}>{JENIS_BERKAS[j]}</option>)}</select></label>
        )}
        <label><span className="label">Keterangan (opsional)</span><input value={ket} onChange={(e) => setKet(e.target.value)} className="input" /></label>
      </div>
      <label className={`btn-outline cursor-pointer focus-within:ring-2 focus-within:ring-brand-600 ${status ? "pointer-events-none opacity-60" : ""}`}>
        <Upload size={16} /> {status || (foto ? "Pilih atau ambil foto" : "Pilih berkas")}
        <input ref={input} type="file" multiple disabled={!!status} accept={foto ? "image/*" : "image/*,application/pdf"} onChange={unggah} className="sr-only" />
      </label>
      <p className="text-xs text-slate-600">{foto ? "Foto besar diperkecil otomatis sebelum diunggah." : "PDF atau foto hasil pindai, maksimal 4 MB per berkas."}</p>
      {gagal.length > 0 && <Alert tone="red">{gagal.map((g) => <p key={g}>{g}</p>)}</Alert>}
      {tampil.length > 0 && <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">{tampil.map((b) => <Berkas key={b.id} b={b} />)}</ul>}
    </div>
  );
}
