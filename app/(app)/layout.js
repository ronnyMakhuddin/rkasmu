import Sidebar from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";
import { getTahunAktif, getSekolah, logoSrc } from "@/lib/tahun";
import { isInstalled, ensureSchema } from "@/lib/setup";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }) {
  if (!(await isInstalled())) redirect("/setup");
  await ensureSchema();
  const user = await requireUser();
  const [tahun, sekolah] = await Promise.all([getTahunAktif(), getSekolah()]);
  return (
    <div className="min-h-screen">
      <Sidebar user={user} tahun={{ tahun: tahun.tahun }} sekolah={{ nama: sekolah.nama }} logo={logoSrc(sekolah)} />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
