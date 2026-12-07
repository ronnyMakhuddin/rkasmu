import { BULAN } from "./constants";

export function rp(n, withPrefix = true) {
  const v = Math.round(Number(n || 0));
  const s = Math.abs(v).toLocaleString("id-ID");
  return (v < 0 ? "-" : "") + (withPrefix ? "Rp " : "") + s;
}
export const angka = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");

const SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
function tb(n) {
  n = Math.floor(n);
  if (n < 12) return SATUAN[n];
  if (n < 20) return tb(n - 10) + " belas";
  if (n < 100) return tb(n / 10) + " puluh" + (n % 10 ? " " + tb(n % 10) : "");
  if (n < 200) return "seratus" + (n - 100 ? " " + tb(n - 100) : "");
  if (n < 1000) return tb(n / 100) + " ratus" + (n % 100 ? " " + tb(n % 100) : "");
  if (n < 2000) return "seribu" + (n - 1000 ? " " + tb(n - 1000) : "");
  if (n < 1e6) return tb(n / 1000) + " ribu" + (n % 1000 ? " " + tb(n % 1000) : "");
  if (n < 1e9) return tb(n / 1e6) + " juta" + (n % 1e6 ? " " + tb(n % 1e6) : "");
  if (n < 1e12) return tb(n / 1e9) + " miliar" + (n % 1e9 ? " " + tb(n % 1e9) : "");
  return tb(n / 1e12) + " triliun" + (n % 1e12 ? " " + tb(n % 1e12) : "");
}
export function terbilang(n) {
  const v = Math.round(Number(n || 0));
  if (v === 0) return "Nol Rupiah";
  const s = (v < 0 ? "minus " : "") + tb(Math.abs(v)) + " rupiah";
  return s.replace(/\s+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function tgl(d) {
  if (!d) return "-";
  const x = typeof d === "string" ? new Date(d.slice(0, 10) + "T00:00:00") : d;
  return `${x.getDate()} ${BULAN[x.getMonth()]} ${x.getFullYear()}`;
}
export function isoDate(d) {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
export const today = () => isoDate(new Date());
