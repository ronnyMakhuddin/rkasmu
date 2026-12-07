import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { isInstalled, migrate, seedReferensi } from "@/lib/setup";
import { q } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { GraduationCap } from "lucide-react";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function install(formData) {
  "use server";
  if (await isInstalled()) redirect("/login");
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const nama = String(formData.get("nama") || "").trim();
  const tahun = Number(formData.get("tahun"));
  if (!username || password.length < 6 || !nama) redirect("/setup?err=1");
  await migrate();
  await seedReferensi();
  await q("UPDATE sekolah SET nama=$1, kepsek_nama=$2, bendahara_nama=$3, kota_ttd=$4 WHERE id=1", [
    formData.get("sekolah") || "SMK Mambaul Ulum", formData.get("kepsek") || null, formData.get("bendahara") || null, formData.get("kota") || null,
  ]);
  await q("INSERT INTO tahun_anggaran (tahun, aktif) VALUES ($1, true) ON CONFLICT (tahun) DO UPDATE SET aktif=true", [tahun]);
  const u = (await q("INSERT INTO users (username, nama, password_hash, role) VALUES ($1,$2,$3,'admin') RETURNING *", [username, nama, await bcrypt.hash(password, 10)]))[0];
  await createSession(u);
  redirect("/");
}

export default async function Setup({ searchParams }) {
  const sp = await searchParams;
  let ready = false, dbErr = null;
  try { ready = await isInstalled(); } catch (e) { dbErr = e.message; }
  if (ready) redirect("/login");
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) dbErr = "DATABASE_URL belum diatur di Environment Variables.";
  const y = new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0);
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-800 to-brand-900 p-4">
      <form action={install} className="card w-full max-w-lg p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-400 text-brand-900"><GraduationCap /></span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Instalasi Aplikasi RKAS</h1>
            <p className="text-sm text-slate-500">Membuat tabel, memuat referensi ARKAS 2027 (±17.000 barang), dan akun admin.</p>
          </div>
        </div>
        {dbErr && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{dbErr}</p>}
        {sp?.err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Lengkapi nama, username, dan kata sandi minimal 6 karakter.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="label">Nama Sekolah</span><input name="sekolah" className="input" defaultValue="SMK Mambaul Ulum" /></label>
          <label><span className="label">Kepala Sekolah</span><input name="kepsek" className="input" /></label>
          <label><span className="label">Bendahara BOS</span><input name="bendahara" className="input" /></label>
          <label><span className="label">Kota (tempat tanda tangan)</span><input name="kota" className="input" placeholder="Mojokerto" /></label>
          <label><span className="label">Tahun Anggaran</span><input name="tahun" type="number" className="input" defaultValue={y} /></label>
          <hr className="sm:col-span-2 border-slate-200" />
          <label className="sm:col-span-2"><span className="label">Nama Admin</span><input name="nama" className="input" required /></label>
          <label><span className="label">Username</span><input name="username" className="input" required autoComplete="username" /></label>
          <label><span className="label">Kata Sandi</span><input name="password" type="password" className="input" required minLength={6} autoComplete="new-password" /></label>
        </div>
        <button className="btn-primary mt-6 w-full py-2.5">Instal &amp; Mulai</button>
        <p className="mt-3 text-center text-xs text-slate-400">Proses memuat referensi bisa memakan waktu 10–30 detik.</p>
      </form>
    </div>
  );
}
