"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Download, FileCheck2, Upload } from "lucide-react";
import { Alert, Badge, Card } from "./ui";
import { periksaImport, simpanImport } from "@/lib/import-actions";

const fmt = (n) => Number(n || 0).toLocaleString("id-ID");
const total = (rows) => rows.reduce((a, h) => a + h.item.volume * h.item.harga_satuan, 0);
const STATUS = { ok: ["green", "Siap"], duplikat: ["slate", "Dilewati"], error: ["red", "Perbaiki"] };

function Tabel({ rows }) {
  return (
    <table className="tbl">
      <thead><tr><th>Baris</th><th>Status</th><th>Kegiatan / Rekening</th><th>Uraian</th><th className="num">Vol</th><th className="num">Harga</th><th className="num">Jumlah</th><th>Tahap/Bln</th><th>Sumber</th></tr></thead>
      <tbody>
        {rows.map(({ baris, status, error, peringatan, item }) => (
          <tr key={baris}>
            <td>{baris}</td>
            <td><Badge tone={STATUS[status][0]}>{STATUS[status][1]}</Badge></td>
            <td className="text-xs"><p>{item.kegiatan_kode} {item.kegiatan_uraian}</p><p className="text-slate-400">{item.rekening_kode}</p></td>
            <td className="min-w-56">
              <p className="font-medium text-slate-900">{item.uraian || "-"} {item.is_buku && <Badge tone="blue">buku</Badge>}</p>
              {item.spesifikasi && <p className="text-xs text-slate-400">{item.spesifikasi}</p>}
              {error.map((e) => <p key={e} className="text-xs text-red-600">{e}</p>)}
              {peringatan.map((e) => <p key={e} className="text-xs text-amber-700">{e}</p>)}
            </td>
            <td className="num">{fmt(item.volume)} {item.satuan}</td>
            <td className="num">{fmt(item.harga_satuan)}</td>
            <td className="num font-semibold">{fmt(Math.round(item.volume * item.harga_satuan))}</td>
            <td>{item.bulan ? `T${item.tahap}/${item.bulan}` : "-"}</td>
            <td className="text-xs">{item.sumber_nama || "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ImportRkas() {
  const [file, setFile] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [selesai, setSelesai] = useState(null);
  const [gagal, setGagal] = useState("");
  const [proses, mulai] = useTransition();

  function kirim(aksi, sukses) {
    setGagal("");
    mulai(async () => {
      try {
        const fd = new FormData();
        fd.set("file", file);
        const r = await aksi(fd);
        if (r.gagal) setGagal(r.gagal); else sukses(r);
      } catch {
        // File yang diubah setelah dipilih ditolak browser saat dikirim ulang.
        setGagal("Gagal mengirim file. Bila file baru saja diubah, pilih ulang filenya lalu coba lagi.");
      }
    });
  }
  const pilih = (f) => { setFile(f || null); setHasil(null); setSelesai(null); setGagal(""); };

  const per = (s) => (hasil || []).filter((h) => h.status === s);
  const siap = per("ok"), salah = per("error"), dobel = per("duplikat");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="1. Unduh & isi template">
          <p className="mb-3 text-sm">Template berisi dropdown kegiatan, rekening, sumber dana, dan bulan, serta daftar harga barang ARKAS. Satu baris untuk satu rincian belanja.</p>
          <a href="/api/rkas/template" className="btn-outline"><Download size={16} /> Unduh Template Excel</a>
        </Card>
        <Card title="2. Unggah & periksa">
          <label className="mb-3 block"><span className="label">File Excel (.xlsx, maks. 4 MB)</span>
            <input type="file" accept=".xlsx" className="input" disabled={proses} onChange={(e) => pilih(e.target.files[0])} />
          </label>
          <button type="button" className="btn-primary" disabled={!file || proses} onClick={() => kirim(periksaImport, (r) => { setSelesai(null); setHasil(r.hasil); })}>
            <FileCheck2 size={16} /> {proses && !hasil ? "Memeriksa…" : "Periksa File"}
          </button>
          <p className="mt-2 text-xs text-slate-500">Belum ada yang disimpan pada langkah ini.</p>
        </Card>
      </div>

      {gagal && <Alert tone="red">{gagal}</Alert>}

      {selesai && (
        <Alert tone="green" title={`${fmt(selesai.tersimpan)} rincian belanja masuk ke RKAS`}>
          <Link href="/perencanaan/rkas" className="underline">Lihat Penyusunan RKAS</Link>
          {selesai.sisa.length > 0 && ` · ${fmt(selesai.sisa.length)} baris di bawah belum masuk. Perbaiki di Excel lalu unggah lagi file yang sama; baris yang sudah masuk akan dilewati.`}
        </Alert>
      )}
      {selesai?.sisa.length > 0 && <Card title="Baris yang perlu diperbaiki" bodyClass="overflow-x-auto"><Tabel rows={selesai.sisa} /></Card>}

      {hasil && (
        <Card title="3. Hasil pemeriksaan" bodyClass="">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              <b className="text-emerald-700">{fmt(siap.length)} siap diimport</b> (Rp {fmt(Math.round(total(siap)))})
              {salah.length > 0 && <> · <b className="text-red-600">{fmt(salah.length)} perlu diperbaiki</b></>}
              {dobel.length > 0 && <> · {fmt(dobel.length)} sudah ada, dilewati</>}
            </p>
            <button type="button" className="btn-primary" disabled={!siap.length || proses} onClick={() => kirim(simpanImport, (r) => { setHasil(null); setSelesai(r); })}>
              <Upload size={16} /> {proses ? "Memproses…" : `Import ${fmt(siap.length)} Baris`}
            </button>
          </div>
          <div className="overflow-x-auto"><Tabel rows={[...salah, ...siap, ...dobel]} /></div>
        </Card>
      )}
    </div>
  );
}
