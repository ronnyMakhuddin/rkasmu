"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Wallet, ClipboardList, CalendarRange, BookOpen, Receipt, Landmark, Banknote,
  FileCheck2, Boxes, FileBarChart, FileText, Settings, LogOut, Menu, X, GraduationCap, Hammer, ListChecks, Flag, CalendarCheck, ChartColumn, Upload,
} from "lucide-react";

const NAV = [
  { group: null, items: [{ href: "/", label: "Dasbor", icon: LayoutDashboard }] },
  { group: "1. Perencanaan", items: [
    { href: "/perencanaan/sumber-dana", label: "Pagu & Sumber Dana", icon: Wallet },
    { href: "/perencanaan/rapor", label: "Unggah Rapor", icon: Upload },
    { href: "/perencanaan/analisis", label: "Hasil Analisis Rapor", icon: ChartColumn },
    { href: "/perencanaan/rkjm", label: "RKJM (4 Tahun)", icon: Flag },
    { href: "/perencanaan/rkt", label: "RKT (Tahunan)", icon: CalendarCheck },
    { href: "/perencanaan/tahapan", label: "Tahapan Penyusunan", icon: ListChecks },
    { href: "/perencanaan/rkas", label: "Penyusunan RKAS", icon: ClipboardList },
    { href: "/perencanaan/kak", label: "KAK Perbaikan Bangunan", icon: Hammer },
    { href: "/perencanaan/anggaran-kas", label: "Anggaran Kas", icon: CalendarRange },
  ] },
  { group: "2. Penatausahaan", items: [
    { href: "/penatausahaan/bku", label: "Buku Kas Umum", icon: BookOpen },
    { href: "/penatausahaan/pajak", label: "Buku Pajak", icon: Receipt },
    { href: "/penatausahaan/rekonsiliasi", label: "Rekonsiliasi Bank", icon: Landmark },
    { href: "/penatausahaan/kas-opname", label: "Kas Opname", icon: Banknote },
  ] },
  { group: "3. Pertanggungjawaban", items: [
    { href: "/spj", label: "Kelengkapan SPJ", icon: FileCheck2 },
    { href: "/aset", label: "Aset & BAST", icon: Boxes },
  ] },
  { group: "4. Pelaporan", items: [
    { href: "/pelaporan", label: "Laporan", icon: FileBarChart },
    { href: "/pelaporan/template", label: "Template Nota & Kwitansi", icon: FileText },
  ] },
  { group: null, items: [{ href: "/pengaturan", label: "Pengaturan", icon: Settings }] },
];

export default function Sidebar({ user, tahun, sekolah, logo }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (h) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/"));
  const exact = (h) => path === h;

  const nav = (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV.map((g, i) => (
        <div key={i}>
          {g.group && <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-brand-100/60">{g.group}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = it.href === "/pelaporan" ? exact(it.href) : active(it.href);
              const Icon = it.icon;
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      on ? "bg-white text-brand-800 shadow-sm" : "text-brand-50/90 hover:bg-white/10"
                    }`}
                  >
                    <Icon size={18} className={on ? "text-brand-700" : "text-brand-100/70"} />
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-5 py-5">
      {logo ? <img src={logo} alt="Logo" className="h-11 w-11 shrink-0 rounded-xl bg-white object-contain p-0.5" /> : <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-400 text-brand-900"><GraduationCap size={22} /></span>}
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold text-white">RKAS {tahun?.tahun}</p>
        <p className="truncate text-xs text-brand-100/80">{sekolah?.nama || "SMK Mambaul Ulum"}</p>
      </div>
    </div>
  );

  const foot = (
    <div className="border-t border-white/10 p-4">
      <p className="truncate text-sm font-semibold text-white">{user?.nama}</p>
      <p className="text-xs capitalize text-brand-100/70">{user?.role}</p>
      <form action="/logout" method="post" className="mt-3">
        <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-brand-50 hover:bg-white/10">
          <LogOut size={16} /> Keluar
        </button>
      </form>
    </div>
  );

  return (
    <>
      <header className="no-print sticky top-0 z-30 flex items-center justify-between bg-brand-800 px-4 py-3 text-white lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Menu"><Menu /></button>
        <span className="text-sm font-bold">RKAS {tahun?.tahun} · {sekolah?.nama || "SMK Mambaul Ulum"}</span>
        <span className="w-6" />
      </header>
      <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-brand-800 lg:flex">
        {brand}{nav}{foot}
      </aside>
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-brand-800">
            <button className="absolute right-3 top-5 text-white" onClick={() => setOpen(false)} aria-label="Tutup"><X /></button>
            {brand}{nav}{foot}
          </aside>
        </div>
      )}
    </>
  );
}
