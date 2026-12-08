"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");
const KEL = { A: "A. Bahan / Material (5.1.02.01.01.0001)", B: "B. Tenaga Kerja / Upah Tukang (5.1.02.02.01.0016)", C: "C. Alat Penunjang (sewa)" };
const CONTOH = [
  { kelompok: "A", uraian: "Papan plafon PVC", volume: 10, satuan: "Dus", harga: 350000 },
  { kelompok: "A", uraian: "Rangka galvalum", volume: 50, satuan: "Batang", harga: 60000 },
  { kelompok: "B", uraian: "Tukang", volume: 7, satuan: "OH", harga: 150000 },
  { kelompok: "B", uraian: "Pekerja / Laden", volume: 7, satuan: "OH", harga: 110000 },
];

export default function KakForm({ action, kak, kegiatan, sumber, sewa, batas }) {
  const [rows, setRows] = useState(kak?.rincian?.length ? kak.rincian : CONTOH);
  const up = (i, k, v) => setRows((x) => x.map((y, j) => (j === i ? { ...y, [k]: v } : y)));
  const tot = (g) => rows.filter((r) => !g || r.kelompok === g).reduce((a, r) => a + Number(r.volume || 0) * Number(r.harga || 0), 0);
  const total = tot();
  const lewat = total > batas;

  return (
    <form action={action} className="space-y-5" encType="multipart/form-data">
      {kak && <input type="hidden" name="id" value={kak.id} />}
      <input type="hidden" name="rincian" value={JSON.stringify(rows)} />
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="sm:col-span-3"><span className="label">Judul Kegiatan</span>
          <input name="judul" required defaultValue={kak?.judul || "Perbaikan Atap Plafon Ruang Kelas"} className="input" /></label>
        <label><span className="label">Kategori kerusakan</span>
          <select name="kategori" defaultValue="ringan" className="input"><option value="ringan">Ringan</option></select>
          <span className="mt-1 block text-[11px] text-red-600">Sedang/berat dilarang (Pasal 66 huruf i)</span></label>
        <label className="sm:col-span-2"><span className="label">Lokasi / Ruang</span><input name="lokasi" defaultValue={kak?.lokasi || ""} placeholder="mis. Ruang Kelas X TKJ 1" className="input" /></label>
        <label className="sm:col-span-2"><span className="label">Kegiatan RKAS (Pemeliharaan Sarpras)</span>
          <select name="kegiatan_kode" defaultValue={kak?.kegiatan_kode || "05.08.01."} className="input">
            {kegiatan.map((k) => <option key={k.kode} value={k.kode}>{k.kode} {k.uraian}</option>)}
          </select></label>
        <label className="sm:col-span-4"><span className="label">Latar Belakang</span>
          <textarea name="latar_belakang" rows={3} className="input" defaultValue={kak?.latar_belakang || "Kondisi atap dan plafon pada bangunan mengalami kebocoran, pelapukan, dan kerusakan akibat usia bangunan serta pengaruh cuaca. Jika tidak segera diperbaiki, air hujan dapat merembes ke struktur dan bagian dalam ruangan sehingga memperparah kerusakan."} /></label>
        <label className="sm:col-span-2"><span className="label">Maksud</span>
          <textarea name="maksud" rows={2} className="input" defaultValue={kak?.maksud || "Memberikan acuan pelaksanaan pekerjaan perbaikan agar sesuai spesifikasi teknis, mutu, waktu, dan biaya."} /></label>
        <label className="sm:col-span-2"><span className="label">Tujuan</span>
          <textarea name="tujuan" rows={2} className="input" defaultValue={kak?.tujuan || "Mengembalikan fungsi bangunan agar aman, bebas bocor, dan nyaman digunakan."} /></label>
        <label className="sm:col-span-2"><span className="label">Spesifikasi teknis (jenis bahan)</span><input name="spesifikasi" defaultValue={kak?.spesifikasi || ""} placeholder="mis. Plafon PVC minimalis glossy" className="input" /></label>
        <label className="sm:col-span-2"><span className="label">Volume pekerjaan</span><input name="volume_pekerjaan" defaultValue={kak?.volume_pekerjaan || ""} placeholder="mis. 48 m²" className="input" /></label>
        <label className="sm:col-span-4"><span className="label">Metode pekerjaan</span><input name="metode" defaultValue={kak?.metode || ""} className="input" /></label>
        <label className="sm:col-span-2"><span className="label">Jadwal pelaksanaan</span><input name="jadwal" defaultValue={kak?.jadwal || "Pekerjaan direncanakan selama 7 hari terhitung saat bahan material telah tersedia"} className="input" /></label>
        <label><span className="label">Bulan rencana</span>
          <select name="bulan" defaultValue={kak?.bulan || 7} className="input">{["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"].map((b, i) => <option key={i} value={i + 1}>{b}</option>)}</select></label>
        <label><span className="label">Tahap</span>
          <select name="tahap" defaultValue={kak?.tahap || 2} className="input"><option value="1">Tahap I</option><option value="2">Tahap II</option></select></label>
        <label className="sm:col-span-2"><span className="label">Sumber dana</span>
          <select name="sumber_dana_id" defaultValue={kak?.sumber_dana_id || sumber[0]?.id} className="input">{sumber.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}</select></label>
        <label className="sm:col-span-2"><span className="label">Rekening alat penunjang (bila ada kelompok C)</span>
          <select name="rekening_alat" defaultValue={kak?.rekening_alat || "5.1.02.02.04.0012"} className="input">{sewa.map((r) => <option key={r.kode} value={r.kode}>{r.kode} {r.nama}</option>)}</select></label>
      </div>

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-xs font-bold uppercase text-slate-500">Rencana Anggaran Biaya</legend>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-12 gap-2">
              <select value={r.kelompok} onChange={(e) => up(i, "kelompok", e.target.value)} className="input col-span-12 sm:col-span-2">
                <option value="A">A. Bahan</option><option value="B">B. Upah</option><option value="C">C. Alat</option>
              </select>
              <input value={r.uraian} onChange={(e) => up(i, "uraian", e.target.value)} placeholder="Uraian pekerjaan / bahan" className="input col-span-12 sm:col-span-4" />
              <input type="number" step="any" value={r.volume} onChange={(e) => up(i, "volume", e.target.value)} className="input col-span-3 sm:col-span-1" />
              <input value={r.satuan} onChange={(e) => up(i, "satuan", e.target.value)} placeholder="Sat" className="input col-span-3 sm:col-span-1" />
              <input type="number" value={r.harga} onChange={(e) => up(i, "harga", e.target.value)} className="input col-span-4 sm:col-span-2" />
              <span className="col-span-1 self-center text-right text-xs tabular-nums sm:col-span-1">{fmt(Number(r.volume || 0) * Number(r.harga || 0))}</span>
              <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="btn-ghost col-span-1 text-red-600"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setRows((x) => [...x, { kelompok: "A", uraian: "", volume: 1, satuan: "", harga: 0 }])} className="btn-outline btn-sm mt-2"><Plus size={14} /> Tambah baris</button>
        <div className="mt-3 grid gap-1 text-sm sm:grid-cols-4">
          {Object.entries(KEL).map(([g, l]) => <p key={g} className="text-slate-600">{l.split(" (")[0]}: <b>Rp {fmt(tot(g))}</b></p>)}
          <p className={`font-bold ${lewat ? "text-red-600" : "text-emerald-700"}`}>Total Rp {fmt(total)} / maks Rp {fmt(batas)}</p>
        </div>
        {lewat && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Melebihi batas kapitalisasi (Pergub Jatim 52/2024). Kurangi lingkup pekerjaan agar tetap kategori ringan.</p>}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label><span className="label">Foto rencana tempat/lokasi yang akan direnovasi</span><input type="file" name="foto_lokasi" accept="image/*" className="input" />
          {kak?.ada_foto_lokasi && <span className="mt-1 block text-[11px] text-emerald-700">Foto sudah ada (pilih file baru untuk mengganti)</span>}</label>
        <label><span className="label">Foto kondisi sarana dari Dapodik</span><input type="file" name="foto_dapodik" accept="image/*" className="input" />
          {kak?.ada_foto_dapodik && <span className="mt-1 block text-[11px] text-emerald-700">Foto sudah ada (pilih file baru untuk mengganti)</span>}</label>
      </div>
      <p className="text-[11px] text-slate-400">Foto maksimal 2 MB per file.</p>
      <button className="btn-primary" disabled={lewat}>Simpan KAK &amp; Masukkan ke RKAS</button>
    </form>
  );
}
