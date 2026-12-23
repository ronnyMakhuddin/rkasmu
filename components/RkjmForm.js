"use client";
import { useState } from "react";
import { Plus, Wand2 } from "lucide-react";
import { Form, Hapus, Isian, PilihGuru, Rows, idBaru, useRows } from "./formulir";
import { simpanRkjm } from "@/lib/rencana-actions";
import { bagiRata, kondisi, programDariRapor, ringkasTren, tahunRkjm, urutIndikator } from "@/lib/rencana";

const BARU = { kode: "", indikator: "", capaian: "", awal: "", akar: "", program: "", pj: "", target: ["", "", "", ""] };

function PilihPrioritas({ indikator, tahunRapor, rows, tambah }) {
  const daftar = indikator.filter((r) => !rows.some((p) => (r.kode ? p.kode === r.kode : p.indikator === r.indikator)));
  const kunci = (r) => r.kode || r.indikator;
  const [pilih, setPilih] = useState(() => daftar.filter((r) => r.capaian === "kurang").map(kunci));
  const terpilih = daftar.filter((r) => pilih.includes(kunci(r)));
  if (!daftar.length) return null;
  return (
    <details className="rounded-lg border border-slate-200" open={rows.length === 0 || undefined} onChange={(e) => e.stopPropagation()}>
      <summary className="cursor-pointer p-3 text-sm font-semibold text-slate-900">Pilih prioritas dari Rapor Pendidikan {tahunRapor} ({daftar.length} indikator)</summary>
      <div className="border-t border-slate-100 p-3">
        <p className="mb-2 text-sm text-slate-600">Urut dari capaian terendah. Yang berstatus Kurang sudah dicentang.</p>
        <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {daftar.map((r) => (
            <li key={kunci(r)}><label className="flex items-start gap-3 py-2 text-sm">
              <input type="checkbox" checked={pilih.includes(kunci(r))} onChange={(e) => setPilih((p) => (e.target.checked ? [...p, kunci(r)] : p.filter((x) => x !== kunci(r))))} className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-700" />
              <span><span className="text-slate-900">{r.kode} {r.indikator}</span><span className="block text-xs tabular-nums text-slate-600">{kondisi({ capaian: r.capaian, awal: r.skor })}</span>{r.tren?.length > 1 && <span className="block text-xs tabular-nums text-slate-600">{r.tren.map((x) => `${x.tahun}: ${x.skor}`).join(" · ")}{ringkasTren(r.kode, r.tren).catatan && `. ${ringkasTren(r.kode, r.tren).catatan}`}</span>}</span>
            </label></li>
          ))}
        </ul>
        <button type="button" disabled={!terpilih.length} onClick={() => { tambah(...terpilih.map((r) => ({ ...programDariRapor(r), id: idBaru() }))); setPilih([]); }} className="btn-outline btn-sm mt-3"><Wand2 size={14} /> Buat {terpilih.length || ""} program dari prioritas</button>
      </div>
    </details>
  );
}

function Program({ r, ganti, hapus, tahun, guru }) {
  const set = (isi) => ganti(r._k, isi);
  const rata = bagiRata(r.awal, r.target[3]);
  return (
    <div className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-6">
      <Isian label="Indikator atau kebutuhan" className="sm:col-span-4"><input value={r.indikator} onChange={(e) => set({ indikator: e.target.value })} className="input font-medium" /></Isian>
      <div className="flex items-end gap-2 sm:col-span-2">
        <Isian label="Penanggung jawab" className="flex-1"><PilihGuru guru={guru} value={r.pj} onChange={(pj) => set({ pj })} /></Isian>
        <Hapus apa={`program ${r.indikator}`} onClick={() => hapus(r._k)} />
      </div>
      <Isian label="Program" className="sm:col-span-6"><textarea rows={2} value={r.program} onChange={(e) => set({ program: e.target.value })} className="input" /></Isian>
      <div className="grid grid-cols-2 gap-3 sm:col-span-6 sm:grid-cols-5">
        <Isian label="Kondisi awal"><input value={r.awal} onChange={(e) => set({ awal: e.target.value })} className="input tabular-nums" /></Isian>
        {tahun.map((th, i) => <Isian key={i} label={`Target ${th}`}><input value={r.target[i]} onChange={(e) => set({ target: r.target.map((x, j) => (j === i ? e.target.value : x)) })} className="input tabular-nums" /></Isian>)}
      </div>
      {rata && rata.some((x, i) => x !== r.target[i]) && (
        <div className="sm:col-span-6"><button type="button" onClick={() => set({ target: rata })} className="btn-outline btn-sm">Bagi rata sampai target {tahun[3]}</button></div>
      )}
      {r.akar && <p className="text-xs text-slate-600 sm:col-span-6">Akar masalah di rapor: {r.akar}</p>}
    </div>
  );
}

function Isi({ rkjm, rapor, awal, guru }) {
  const { rows, ganti, tambah, hapus } = useRows(rkjm?.program || []);
  const [mulai, setMulai] = useState(rkjm?.tahun_awal || awal);
  const tahun = tahunRkjm(mulai);
  return (
    <>
      <input type="hidden" name="tahun_rapor" value={rkjm?.program?.length ? rkjm.tahun_rapor || "" : rapor?.tahun_rapor || ""} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Isian label={`Tahun pertama (periode ${tahun[0]}–${tahun[3]})`}>
          <select name="tahun_awal" value={mulai} onChange={(e) => setMulai(Number(e.target.value))} className="input">{[3, 2, 1, 0].map((i) => <option key={i} value={awal - i}>{awal - i}</option>)}</select></Isian>
        <Isian label="Tanggal penetapan"><input type="date" name="tanggal" defaultValue={rkjm?.tanggal || ""} className="input" /></Isian>
      </div>
      <Isian label="Visi sekolah"><textarea name="visi" rows={2} defaultValue={rkjm?.visi || ""} className="input" /></Isian>
      <div className="grid gap-3 sm:grid-cols-2">
        <Isian label="Misi (satu per baris)"><textarea name="misi" rows={5} defaultValue={rkjm?.misi || ""} className="input" /></Isian>
        <Isian label="Tujuan sekolah (satu per baris)"><textarea name="tujuan" rows={5} defaultValue={rkjm?.tujuan || ""} className="input" /></Isian>
      </div>
      <Rows rows={rows} />
      <h3 className="text-sm font-bold text-slate-900">Program {tahun[0]}–{tahun[3]}</h3>
      {rapor?.rows?.length > 0 && <PilihPrioritas indikator={urutIndikator(rapor.rows)} tahunRapor={rapor.tahun_rapor} rows={rows} tambah={tambah} />}
      {rows.length > 0 && <p className="text-sm text-slate-600">Target yang terisi hanya saran awal: kembali ke skor tertinggi yang pernah dicapai, atau menutup seperempat jarak ke 100, mana yang lebih tinggi. Sesuaikan dengan kesepakatan sekolah dan komite.</p>}
      <div className="space-y-3">{rows.map((r) => <Program key={r._k} r={r} ganti={ganti} hapus={hapus} tahun={tahun} guru={guru} />)}</div>
      <button type="button" onClick={() => tambah({ ...BARU, id: idBaru() })} className="btn-outline btn-sm"><Plus size={14} /> Tambah program di luar rapor</button>
    </>
  );
}

export default function RkjmForm({ tahunId, ...data }) {
  return <Form action={simpanRkjm} tahunId={tahunId}><Isi {...data} /></Form>;
}
