"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";

// Unsur formulir bersama untuk tahapan penyusunan, RKJM, dan RKT.
export const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");
export const idBaru = () => Math.random().toString(36).slice(2, 12).padEnd(8, "0");
export const Ubah = createContext(() => {});

/** Daftar baris yang bisa ditambah, diubah, dan dihapus. Setiap perubahan menandai formulir belum disimpan. */
export function useRows(awal) {
  const tandai = useContext(Ubah);
  const [rows, set] = useState(() => awal.map((r) => ({ ...r, _k: idBaru() })));
  const setRows = (f) => { tandai(true); set(f); };
  return {
    rows,
    ganti: (k, isi) => setRows((x) => x.map((r) => (r._k === k ? { ...r, ...isi } : r))),
    tambah: (...baru) => setRows((x) => [...x, ...baru.map((r) => ({ ...r, _k: idBaru() }))]),
    atur: (baru) => setRows(() => baru.map((r) => (r._k ? r : { ...r, _k: idBaru() }))),
    hapus: (k) => setRows((x) => x.filter((r) => r._k !== k)),
  };
}

function Tombol({ berubah }) {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-0 -mx-5 -mb-5 flex items-center gap-3 rounded-b-xl border-t border-slate-200 bg-white px-5 py-3">
      <button className="btn-primary" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>
      {berubah && !pending && <span className="text-xs font-medium text-amber-800">Ada perubahan yang belum disimpan</span>}
    </div>
  );
}

export function Form({ action, tahunId, children }) {
  const [berubah, setBerubah] = useState(false);
  useEffect(() => {
    if (!berubah) return;
    const cegah = (e) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [berubah]);
  return (
    <Ubah.Provider value={setBerubah}>
      <form action={action} onChange={() => setBerubah(true)} onSubmit={() => setBerubah(false)} className="space-y-5">
        <input type="hidden" name="tahun_id" value={tahunId} />
        {children}
        <Tombol berubah={berubah} />
      </form>
    </Ubah.Provider>
  );
}

export const Rows = ({ rows }) => <input type="hidden" name="rows" value={JSON.stringify(rows.map(({ _k, ...r }) => r))} />;

export function Isian({ label, className = "", children }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>;
}

export function Rupiah({ value, onChange, ...p }) {
  return <input {...p} inputMode="numeric" value={Number(value) ? fmt(value) : ""} placeholder="0" onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")))} className="input text-right tabular-nums" />;
}

export function Pilihan({ opsi, value, kosong, onChange, ...p }) {
  return (
    <select {...p} value={value || ""} onChange={(e) => onChange(e.target.value)} className="input">
      {kosong && <option value="">{kosong}</option>}
      {Object.entries(opsi).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

/** Pilihan nama guru. Nama lama yang tidak ada di daftar tetap tampil supaya isinya tidak hilang. */
export function PilihGuru({ guru, value, onChange }) {
  if (!guru.length) return <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Isi daftar guru di Pengaturan" className="input" />;
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value)} className="input">
      <option value="">Pilih guru</option>
      {value && !guru.includes(value) && <option value={value}>{value} (tidak ada di daftar)</option>}
      {guru.map((g) => <option key={g} value={g}>{g}</option>)}
    </select>
  );
}

export const Hapus = ({ onClick, apa }) => <button type="button" onClick={onClick} aria-label={`Hapus ${apa}`} className="btn-ghost btn-sm text-red-600"><Trash2 size={15} /></button>;
