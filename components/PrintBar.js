"use client";
import { Printer, ArrowLeft } from "lucide-react";

export default function PrintBar({ title, children }) {
  return (
    <div className="no-print sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white/95 px-4 py-2 font-sans backdrop-blur">
      <button onClick={() => (history.length > 1 ? history.back() : window.close())} className="btn-ghost btn-sm"><ArrowLeft size={14} /> Kembali</button>
      <span className="text-sm font-semibold text-slate-700">{title}</span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {children}
        <button onClick={() => window.print()} className="btn-primary btn-sm"><Printer size={14} /> Cetak / Simpan PDF</button>
      </div>
    </div>
  );
}
