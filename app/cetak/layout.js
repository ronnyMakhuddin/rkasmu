import { requireUser } from "@/lib/auth";
import { ensureSchema } from "@/lib/setup";

export const dynamic = "force-dynamic";

export default async function CetakLayout({ children }) {
  await requireUser();
  await ensureSchema();
  return <div className="print-page min-h-screen bg-slate-200 pb-8 print:bg-white">{children}</div>;
}
