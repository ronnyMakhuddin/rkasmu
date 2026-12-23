"use client";
import { useState } from "react";
import { Plus, Wand2 } from "lucide-react";
import { Form, Hapus, Isian, PilihGuru, Pilihan, Rows, fmt, idBaru, useRows } from "./formulir";
import { simpanRkt } from "@/lib/rencana-actions";
import { kondisi } from "@/lib/rencana";
import { dariRekomendasi, isiOtomatis } from "@/lib/saran-kegiatan";
import { BULAN } from "@/lib/constants";

const OPSI_BULAN = Object.fromEntries(BULAN.map((b, i) => [i + 1, b]));

function Kegiatan({ r, ganti, hapus, kegiatan, disarankan, guru }) {
  const set = (isi) => ganti(r._k, isi);
  return (
    <div className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-6">
      <div className="flex items-end gap-2 sm:col-span-6">
        <Isian label="Kegiatan benahi" className="flex-1"><textarea rows={r.kegiatan.length > 100 ? 3 : 1} value={r.kegiatan} onChange={(e) => set({ kegiatan: e.target.value })} className="input font-medium" /></Isian>
        <Hapus apa={`kegiatan ${r.kegiatan}`} onClick={() => hapus(r._k)} />
      </div>
      <Isian label="Akar masalah" className="sm:col-span-6"><input value={r.akar || ""} onChange={(e) => set({ akar: e.target.value })} className="input" /></Isian>
      <Isian label="Penjelasan implementasi" className="sm:col-span-6"><textarea rows={r.penjelasan.length > 160 ? 4 : 2} value={r.penjelasan} onChange={(e) => set({ penjelasan: e.target.value })} className="input" /></Isian>
      <Isian label="Penanggung jawab" className="sm:col-span-2"><PilihGuru guru={guru} value={r.pj} onChange={(pj) => set({ pj })} /></Isian>
      <Isian label="Mulai" className="sm:col-span-2"><Pilihan opsi={OPSI_BULAN} kosong="Pilih bulan" value={r.mulai} onChange={(v) => set({ mulai: Number(v) || null })} /></Isian>
      <Isian label="Selesai" className="sm:col-span-2"><Pilihan opsi={OPSI_BULAN} kosong="Pilih bulan" value={r.selesai} onChange={(v) => set({ selesai: Number(v) || null })} /></Isian>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={!!r.biaya} onChange={(e) => set({ biaya: e.target.checked })} className="h-4 w-4 accent-emerald-700" /> Membutuhkan biaya</label>
      {r.biaya && (
        <Isian label="Kegiatan ARKAS" className="sm:col-span-4">
          <select value={r.kegiatan_kode} onChange={(e) => set({ kegiatan_kode: e.target.value })} className="input">
            <option value="">Pilih kegiatan</option>
            {disarankan.length > 0 && <optgroup label="Disarankan rapor">{disarankan.map((k) => <option key={k.kode} value={k.kode}>{k.kode} {k.uraian}</option>)}</optgroup>}
            {kegiatan.map(([g, ks]) => <optgroup key={g} label={g}>{ks.map((k) => <option key={k.kode} value={k.kode}>{k.kode} {k.uraian}</option>)}</optgroup>)}
          </select></Isian>
      )}
      {r.biaya && r.telaah !== undefined && <p className="text-xs tabular-nums text-slate-600 sm:col-span-6">{r.telaah || r.rkas ? `Telaah kebutuhan Rp ${fmt(r.telaah)}, sudah di RKAS Rp ${fmt(r.rkas)}` : "Belum dianggarkan"}</p>}
    </div>
  );
}

/** Rekomendasi rapor untuk indikator program ini. */
function Saran({ daftar, onTambah }) {
  const [pilih, setPilih] = useState([]);
  if (!daftar.length) return null;
  const terpilih = daftar.filter((u) => pilih.includes(u.id));
  return (
    <details className="rounded-lg bg-slate-50" onChange={(e) => e.stopPropagation()}>
      <summary className="cursor-pointer p-3 text-sm font-medium text-slate-900">Rekomendasi Rapor Pendidikan ({daftar.length})</summary>
      <div className="px-3 pb-3">
        <ul className="max-h-72 overflow-y-auto">
          {daftar.map((u) => <li key={u.id}><label className="flex items-start gap-3 py-1.5 text-sm">
            <input type="checkbox" checked={pilih.includes(u.id)} onChange={(e) => setPilih((p) => (e.target.checked ? [...p, u.id] : p.filter((x) => x !== u.id)))} className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-700" /> <span><span className="font-medium text-slate-900">{u.akar}</span><span className="block text-xs text-slate-600">{u.benahi}</span></span></label></li>)}
        </ul>
        <button type="button" disabled={!terpilih.length} onClick={() => { onTambah(terpilih); setPilih([]); }} className="btn-outline btn-sm mt-2"><Plus size={14} /> Tambahkan {terpilih.length || ""} kegiatan</button>
      </div>
    </details>
  );
}

function Isi({ rkt, kelompok, rekomendasi, kegiatan, tahun, guru }) {
  const { rows, ganti, tambah, atur, hapus } = useRows(kelompok.flatMap((p) => p.kegiatan.map((k) => ({ ...k, program_id: p.id }))));
  const baru = (program_id, isi = {}) => ({ id: idBaru(), program_id, rekom_id: "", akar: "", kegiatan: "", kegiatan_kode: "", penjelasan: "", biaya: true, pj: "", mulai: null, selesai: null, ...isi });
  const dipakai = new Set(rows.map((r) => r.rekom_id));
  const ref = new Map(kegiatan.flatMap(([, ks]) => ks).map((k) => [k.kode, k]));
  const arkas = (r) => (rekomendasi.find((x) => x.id === r.rekom_id)?.arkas || []).map((k) => ref.get(k)).filter(Boolean);
  const kodeAda = new Set(ref.keys());
  const [pesan, setPesan] = useState("");
  const hitung = (program) => isiOtomatis({ rows, program, rekomendasi, kodeAda, buat: baru });
  const perlu = (program) => { const h = hitung(program); return h.baru + h.lengkap > 0; };
  const isi = (program) => {
    const h = hitung(program);
    atur(h.rows);
    setPesan([h.baru && `${h.baru} kegiatan diisi`, h.lengkap && `${h.lengkap} kegiatan dilengkapi`].filter(Boolean).join(", ") + ". Periksa isinya, lalu klik Simpan.");
  };
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3"><Isian label="Tanggal penetapan"><input type="date" name="tanggal" defaultValue={rkt.tanggal || ""} className="input" /></Isian></div>
      <Rows rows={rows} />
      {(perlu(kelompok) || pesan) && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-3">
          <p className="text-sm text-slate-700">Isi otomatis memakai rekomendasi Rapor Pendidikan. Untuk indikator tanpa rekomendasi, sarannya disusun aplikasi, jadi sesuaikan dengan keadaan sekolah. Isian yang sudah ada tidak ditimpa.</p>
          {perlu(kelompok) && <button type="button" onClick={() => isi(kelompok)} className="btn-outline btn-sm"><Wand2 size={14} /> Isi otomatis semua program</button>}
          <p role="status" className="text-sm font-medium text-emerald-800">{pesan}</p>
        </div>
      )}
      {kelompok.map((p) => (
        <section key={p.id} className="space-y-3 border-t border-slate-200 pt-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{p.kode} {p.indikator}</h3>
            <p className="text-sm text-slate-700">{p.program}</p>
            <p className="mt-1 text-xs tabular-nums text-slate-600">{[kondisi(p) && `Kondisi awal: ${kondisi(p)}`, p.sasaran && `Target ${tahun}: ${p.sasaran}`].filter(Boolean).join(" · ")}</p>
            {p.akar && <p className="mt-1 text-xs text-slate-600">Akar masalah: {p.akar}</p>}
          </div>
          {rows.filter((r) => r.program_id === p.id).map((r) => <Kegiatan key={r._k} r={r} ganti={ganti} hapus={hapus} kegiatan={kegiatan} disarankan={arkas(r)} guru={guru} />)}
          {p.id && <>
            <Saran daftar={rekomendasi.filter((u) => u.kode === p.kode && !dipakai.has(u.id))} onTambah={(us) => tambah(...us.map((u) => baru(p.id, dariRekomendasi(u, p, kodeAda))))} />
            <div className="flex flex-wrap gap-2">
              {perlu([p]) && <button type="button" onClick={() => isi([p])} aria-label={`Isi otomatis ${p.kode} ${p.indikator}`} className="btn-outline btn-sm"><Wand2 size={14} /> Isi otomatis</button>}
              <button type="button" onClick={() => tambah(baru(p.id, { pj: p.pj }))} className="btn-outline btn-sm"><Plus size={14} /> Tambah kegiatan</button>
            </div>
          </>}
        </section>
      ))}
      <Isian label="Catatan"><textarea name="catatan" rows={3} defaultValue={rkt.catatan || ""} className="input" /></Isian>
    </>
  );
}

export default function RktForm({ tahunId, ...data }) {
  return <Form action={simpanRkt} tahunId={tahunId}><Isi {...data} /></Form>;
}
