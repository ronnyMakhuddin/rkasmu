import Link from "next/link";
import { BULAN } from "@/lib/constants";

export default function BulanPicker({ base, bulan, extra = "", semua = true }) {
  return (
    <div className="flex flex-wrap gap-1">
      {semua && <Link href={`${base}?${extra}`} className={`btn-sm ${!bulan ? "btn-primary" : "btn-outline"}`}>Setahun</Link>}
      {BULAN.map((b, i) => (
        <Link key={b} href={`${base}?bulan=${i + 1}${extra ? `&${extra}` : ""}`} className={`btn-sm ${bulan === i + 1 ? "btn-primary" : "btn-outline"}`}>{b.slice(0, 3)}</Link>
      ))}
    </div>
  );
}
