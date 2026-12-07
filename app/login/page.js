import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { one } from "@/lib/db";
import { createSession, getSession } from "@/lib/auth";
import { isInstalled } from "@/lib/setup";
import { GraduationCap } from "lucide-react";

export const dynamic = "force-dynamic";

async function login(formData) {
  "use server";
  const u = await one("SELECT * FROM users WHERE username = $1", [String(formData.get("username") || "").trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(formData.get("password") || ""), u.password_hash))) redirect("/login?err=1");
  await createSession(u);
  redirect("/");
}

export default async function Login({ searchParams }) {
  if (!(await isInstalled())) redirect("/setup");
  if (await getSession()) redirect("/");
  const sp = await searchParams;
  const s = await one("SELECT nama, logo_url IS NOT NULL AS ada_logo, updated_at FROM sekolah WHERE id=1");
  const logo = s?.ada_logo ? `/api/logo?v=${new Date(s.updated_at || 0).getTime()}` : null;
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-gradient-to-br from-brand-700 to-brand-900 p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          {logo ? <img src={logo} alt="Logo" className="h-14 w-14 rounded-xl bg-white object-contain p-1" /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-400 text-brand-900"><GraduationCap /></span>}
          <span className="text-lg font-bold">{s?.nama || "SMK Mambaul Ulum"}</span>
        </div>
        <div>
          <h1 className="text-4xl font-extrabold leading-tight">Rencana Kegiatan &amp; Anggaran Sekolah</h1>
          <p className="mt-4 max-w-md text-brand-100">Perencanaan, BKU, SPJ, aset, hingga pelaporan Dana BOSP &amp; BPOPP dalam satu aplikasi, sesuai Permendikdasmen No. 8 Tahun 2026.</p>
        </div>
        <p className="text-xs text-brand-100/70">Transparan · Akuntabel · Tertib Administrasi</p>
      </div>
      <div className="grid place-items-center p-6">
        <form action={login} className="w-full max-w-sm">
          {logo && <img src={logo} alt="Logo" className="mb-4 h-16 w-16 object-contain lg:hidden" />}
          <h2 className="text-2xl font-bold text-slate-900">Masuk</h2>
          <p className="mt-1 text-sm text-slate-500">Gunakan akun yang diberikan administrator.</p>
          {sp?.err && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Username atau kata sandi salah.</p>}
          <label className="mt-6 block"><span className="label">Username</span><input name="username" className="input" required autoComplete="username" /></label>
          <label className="mt-4 block"><span className="label">Kata Sandi</span><input name="password" type="password" className="input" required autoComplete="current-password" /></label>
          <button className="btn-primary mt-6 w-full py-2.5">Masuk</button>
        </form>
      </div>
    </div>
  );
}
