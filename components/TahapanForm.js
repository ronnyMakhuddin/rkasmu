"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { ChevronDown, Plus, Trash2, Wand2 } from "lucide-react";
import CariBarang from "./CariBarang";
import { simpanTahap } from "@/lib/penyusunan-actions";
import { BULAN, KOMPONEN } from "@/lib/constants";
import { CAPAIAN, DASAR, PRIORITAS, UNSUR, INDIKATOR_AWAL, biaya, perluBenahi, totalBiaya } from "@/lib/tahapan";

const fmt = (n) => Math.round(Number(n || 0)).toLocaleString("id-ID");
const idBaru = () => Math.random().toString(36).slice(2, 12).padEnd(8, "0");
const Ubah = createContext(() => {});

/** Daftar baris yang bisa ditambah, diubah, dan dihapus. Setiap perubahan menandai formulir belum disimpan. */
function useRows(awal) {
  const tandai = useContext(Ubah);
  const [rows, set] = useState(() => awal.map((r) => ({ ...r, _k: idBaru() })));
  const setRows = (f) => { tandai(true); set(f); };
  return {
    rows,
    ganti: (k, isi) => setRows((x) => x.map((r) => (r._k === k ? { ...r, ...isi } : r))),
    tambah: (...baru) => setRows((x) => [...x, ...baru.map((r) => ({ ...r, _k: idBaru() }))]),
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

function Form({ langkah, tahunId, children }) {
  const [berubah, setBerubah] = useState(false);
  useEffect(() => {
    if (!berubah) return;
    const cegah = (e) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [berubah]);
  return (
    <Ubah.Provider value={setBerubah}>
      <form action={simpanTahap} onChange={() => setBerubah(true)} onSubmit={() => setBerubah(false)} className="space-y-5">
        <input type="hidden" name="langkah" value={langkah} />
        <input type="hidden" name="tahun_id" value={tahunId} />
        {children}
        <Tombol berubah={berubah} />
      </form>
    </Ubah.Provider>
  );
}

const Rows = ({ rows }) => <input type="hidden" name="rows" value={JSON.stringify(rows.map(({ _k, ...r }) => r))} />;

function Isian({ label, className = "", children }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>;
}

function Rupiah({ value, onChange, ...p }) {
  return <input {...p} inputMode="numeric" value={Number(value) ? fmt(value) : ""} placeholder="0" onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")))} className="input text-right tabular-nums" />;
}

function Pilihan({ opsi, value, kosong, onChange, ...p }) {
  return (
    <select {...p} value={value || ""} onChange={(e) => onChange(e.target.value)} className="input">
      {kosong && <option value="">{kosong}</option>}
      {Object.entries(opsi).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

const Hapus = ({ onClick, apa }) => <button type="button" onClick={onClick} aria-label={`Hapus ${apa}`} className="btn-ghost btn-sm text-red-600"><Trash2 size={15} /></button>;

/* ---------- 1. Rapor Pendidikan ---------- */
function IsiRapor({ data }) {
  const { rows, ganti, tambah, hapus } = useRows(data?.rows?.length ? data.rows : INDIKATOR_AWAL.map((indikator) => ({ indikator, capaian: "", akar: "", benahi: "" })));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Isian label="Tanggal tinjauan"><input type="date" name="tanggal" defaultValue={data?.tanggal || ""} className="input" /></Isian>
        <Isian label="Rapor Pendidikan tahun"><input name="tahun_rapor" inputMode="numeric" defaultValue={data?.tahun_rapor || ""} className="input" /></Isian>
      </div>
      <Rows rows={rows} />
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r._k} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-6">
            <Isian label="Indikator" className="sm:col-span-4"><input value={r.indikator} onChange={(e) => ganti(r._k, { indikator: e.target.value })} className="input font-medium" /></Isian>
            <div className="flex items-end gap-2 sm:col-span-2">
              <Isian label="Capaian" className="flex-1"><Pilihan opsi={CAPAIAN} kosong="Pilih capaian" value={r.capaian} onChange={(capaian) => ganti(r._k, { capaian })} /></Isian>
              <Hapus apa={`indikator ${r.indikator}`} onClick={() => hapus(r._k)} />
            </div>
            {r.skor && <p className="-mt-1 text-xs tabular-nums text-slate-600 sm:col-span-6">Skor {r.skor}{r.skor_lalu && `, tahun sebelumnya ${r.skor_lalu}`}</p>}
            {!perluBenahi(r) && r.akar && <p className="text-xs text-slate-600 sm:col-span-6">Bisa diperhatikan: {r.akar}</p>}
            {perluBenahi(r) && (
              <>
                <Isian label="Akar masalah" className="sm:col-span-3"><textarea rows={r.akar?.length > 80 ? 4 : 2} value={r.akar} onChange={(e) => ganti(r._k, { akar: e.target.value })} className="input" /></Isian>
                <Isian label="Rencana benahi (kegiatan yang dibutuhkan)" className="sm:col-span-3"><textarea rows={r.benahi?.length > 80 ? 4 : 2} value={r.benahi} onChange={(e) => ganti(r._k, { benahi: e.target.value })} className="input" /></Isian>
              </>
            )}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => tambah({ indikator: "", capaian: "", akar: "", benahi: "" })} className="btn-outline btn-sm"><Plus size={14} /> Tambah indikator</button>
      <Isian label="Catatan tinjauan"><textarea name="catatan" rows={3} defaultValue={data?.catatan || ""} className="input" /></Isian>
    </>
  );
}

/* ---------- 2. Evaluasi BOSP ---------- */
function IsiEvaluasi({ data, tahunBerjalan, dariBku }) {
  const { rows, ganti } = useRows(KOMPONEN.map((k) => data?.rows?.find((r) => r.kode === k.kode) || { kode: k.kode, anggaran: 0, realisasi: 0, catatan: "" }));
  const tot = (f) => rows.reduce((a, r) => a + Number(r[f] || 0), 0);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Isian label="Tanggal evaluasi"><input type="date" name="tanggal" defaultValue={data?.tanggal || ""} className="input" /></Isian>
        <Isian label="Tahun yang dievaluasi"><input name="tahun" type="number" defaultValue={data?.tahun || tahunBerjalan} className="input" /></Isian>
      </div>
      {dariBku ? (
        <button type="button" className="btn-outline btn-sm" onClick={() => rows.forEach((r) => ganti(r._k, { anggaran: Math.round(dariBku[r.kode]?.anggaran || 0), realisasi: Math.round(dariBku[r.kode]?.realisasi || 0) }))}>
          <Wand2 size={14} /> Isi angka dari RKAS & BKU {tahunBerjalan}
        </button>
      ) : <p className="text-sm text-slate-600">RKAS BOSP {tahunBerjalan} tidak ada di aplikasi ini, jadi isi angkanya dari ARKAS atau laporan realisasi {tahunBerjalan}.</p>}
      <Rows rows={rows} />
      <div className="space-y-3">
        {rows.map((r) => {
          const persen = r.anggaran ? Math.round((r.realisasi / r.anggaran) * 100) : null;
          const nama = KOMPONEN.find((k) => k.kode === r.kode).nama;
          return (
            <div key={r.kode} className="rounded-lg border border-slate-200 p-3">
              <p className="mb-2 flex justify-between gap-3 text-sm font-medium text-slate-900"><span>{r.kode}. {nama}</span>
                {persen !== null && <span className={`tabular-nums ${persen > 100 ? "text-red-700" : "text-slate-600"}`}>{persen}%</span>}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Isian label="Anggaran (Rp)"><Rupiah value={r.anggaran} onChange={(anggaran) => ganti(r._k, { anggaran })} /></Isian>
                <Isian label="Realisasi (Rp)"><Rupiah value={r.realisasi} onChange={(realisasi) => ganti(r._k, { realisasi })} /></Isian>
                <Isian label="Kendala / tindak lanjut" className="col-span-2"><input value={r.catatan} onChange={(e) => ganti(r._k, { catatan: e.target.value })} className="input" /></Isian>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-sm font-semibold tabular-nums text-slate-900">Total anggaran Rp {fmt(tot("anggaran"))}, realisasi Rp {fmt(tot("realisasi"))}, sisa Rp {fmt(tot("anggaran") - tot("realisasi"))}</p>
      <Isian label="Kesimpulan evaluasi (apa yang dilanjutkan, dikurangi, atau diperbaiki)"><textarea name="kesimpulan" rows={4} defaultValue={data?.kesimpulan || ""} className="input" /></Isian>
    </>
  );
}

/* ---------- 3. Telaah kebutuhan ---------- */
const KEBUTUHAN_BARU = { kebutuhan: "", spesifikasi: "", alasan: "", dasar: "rutin", prioritas: "sedang", kegiatan_kode: "", rekening_kode: "", barang_id: "", volume: 1, satuan: "", harga: 0, sumber_dana_id: null, bulan: null, is_buku: false };

function Kebutuhan({ r, ganti, hapus, kegiatan, rekening, sumber, diRkas }) {
  const set = (isi) => ganti(r._k, isi);
  const [buka, setBuka] = useState(!r.kebutuhan); // baris baru langsung terbuka dan tidak menutup saat namanya mulai diisi
  return (
    <details className="group rounded-lg border border-slate-200" open={buka} onToggle={(e) => setBuka(e.currentTarget.open)}>
      <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
        <ChevronDown size={16} className="shrink-0 text-slate-500 transition group-open:rotate-180" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-slate-900">{r.kebutuhan || "Kebutuhan baru"}</span>
          <span className="block text-xs text-slate-600">Prioritas {PRIORITAS[r.prioritas].toLowerCase()} · {DASAR[r.dasar]}{diRkas !== undefined && " · sudah di RKAS"}</span>
        </span>
        <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-slate-900">Rp {fmt(biaya(r))}</span>
      </summary>
      <div className="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-6">
        {diRkas !== undefined && <p className="text-xs text-slate-600 sm:col-span-6">Sudah ada di RKAS senilai Rp {fmt(diRkas)}. Perubahan di sini tidak mengubah RKAS; ubah rinciannya di menu Penyusunan RKAS.</p>}
        <div className="sm:col-span-6"><span className="label">Cari dari referensi barang/jasa ARKAS (mengisi nama, rekening, satuan, dan harga)</span>
          <CariBarang onPilih={(b) => set({ barang_id: b.id, kebutuhan: b.nama, satuan: b.satuan || "", rekening_kode: b.kode_rekening, harga: Number(b.harga_maks || 0) })} /></div>
        <Isian label="Kebutuhan" className="sm:col-span-4"><input value={r.kebutuhan} onChange={(e) => set({ kebutuhan: e.target.value })} className="input" /></Isian>
        <Isian label="Prioritas" className="sm:col-span-2"><Pilihan opsi={PRIORITAS} value={r.prioritas} onChange={(prioritas) => set({ prioritas })} /></Isian>
        <Isian label="Dasar kebutuhan" className="sm:col-span-2"><Pilihan opsi={DASAR} value={r.dasar} onChange={(dasar) => set({ dasar })} /></Isian>
        <Isian label="Alasan / kondisi nyata" className="sm:col-span-4"><input value={r.alasan} onChange={(e) => set({ alasan: e.target.value })} className="input" /></Isian>
        <div className="grid grid-cols-2 gap-3 sm:col-span-6 sm:grid-cols-4">
          <Isian label="Volume"><input type="number" step="any" min="0" value={r.volume || ""} onChange={(e) => set({ volume: Number(e.target.value) })} className="input" /></Isian>
          <Isian label="Satuan"><input value={r.satuan} onChange={(e) => set({ satuan: e.target.value })} className="input" /></Isian>
          <Isian label="Perkiraan harga (Rp)"><Rupiah value={r.harga} onChange={(harga) => set({ harga })} /></Isian>
          <Isian label="Bulan rencana"><Pilihan opsi={Object.fromEntries(BULAN.map((b, i) => [i + 1, b]))} kosong="Pilih bulan" value={r.bulan} onChange={(v) => set({ bulan: Number(v) || null })} /></Isian>
        </div>
        <Isian label="Kegiatan ARKAS" className="sm:col-span-3">
          <select value={r.kegiatan_kode} onChange={(e) => set({ kegiatan_kode: e.target.value })} className="input">
            <option value="">Pilih kegiatan</option>
            {kegiatan.map(([g, ks]) => <optgroup key={g} label={g}>{ks.map((k) => <option key={k.kode} value={k.kode}>{k.kode} {k.uraian}</option>)}</optgroup>)}
          </select></Isian>
        <Isian label="Rekening belanja" className="sm:col-span-3">
          <select value={r.rekening_kode} onChange={(e) => set({ rekening_kode: e.target.value, barang_id: "" })} className="input">
            <option value="">Pilih rekening</option>
            {rekening.map(([g, rs]) => <optgroup key={g} label={g}>{rs.map((x) => <option key={x.kode} value={x.kode}>{x.kode} {x.nama}</option>)}</optgroup>)}
          </select></Isian>
        {sumber.length > 1 && <Isian label="Sumber dana" className="sm:col-span-3"><Pilihan opsi={Object.fromEntries(sumber.map((s) => [s.id, s.nama]))} kosong="Pilih sumber dana" value={r.sumber_dana_id} onChange={(v) => set({ sumber_dana_id: Number(v) || null })} /></Isian>}
        <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" checked={!!r.is_buku} onChange={(e) => set({ is_buku: e.target.checked })} className="h-4 w-4 accent-emerald-700" /> Pengadaan buku (hitungan minimal 10%)</label>
        <div className="sm:col-span-6"><button type="button" onClick={() => hapus(r._k)} className="btn-ghost btn-sm text-red-600"><Trash2 size={14} /> Hapus kebutuhan</button></div>
      </div>
    </details>
  );
}

/** Kegiatan ARKAS yang disarankan Rapor Pendidikan; dipilih sekolah, tidak otomatis menjadi kebutuhan. */
function UsulanRapor({ rapor, rows, tambah }) {
  const [pilih, setPilih] = useState([]);
  const TINGKAT = ["kurang", "sedang", "baik"];
  const peta = Object.fromEntries(rapor.rows.map((r) => [r.kode, r]));
  const daftar = rapor.usulan.map((u) => {
    const ind = u.indikator.map((k) => peta[k]).filter(Boolean).sort((a, b) => TINGKAT.indexOf(a.capaian) - TINGKAT.indexOf(b.capaian));
    return { ...u, ind, t: TINGKAT.indexOf(ind[0]?.capaian ?? "baik") };
  }).filter((u) => !rows.some((r) => r.dasar === "rapor" && (r.usulan === u.nama || r.kebutuhan === u.nama))).sort((a, b) => a.t - b.t);
  if (!daftar.length) return null;
  const terpilih = daftar.filter((u) => pilih.includes(u.nama));
  const kirim = () => {
    tambah(...terpilih.map((u) => ({
      ...KEBUTUHAN_BARU, id: idBaru(), kebutuhan: u.nama, usulan: u.nama, kegiatan_kode: u.kegiatan_kode, dasar: "rapor", prioritas: ["tinggi", "tinggi", "sedang"][u.t] || "sedang",
      alasan: u.ind.map((r) => `${r.kode} ${r.indikator}: ${CAPAIAN[r.capaian]}`).join("; ").slice(0, 1000),
    })));
    setPilih([]);
  };
  return (
    <details className="rounded-lg border border-slate-200" open={rows.length === 0 || undefined} onChange={(e) => e.stopPropagation()}>
      <summary className="cursor-pointer p-3 text-sm font-semibold text-slate-900">Kegiatan yang disarankan Rapor Pendidikan {rapor.tahun_rapor} ({daftar.length})</summary>
      <div className="border-t border-slate-100 p-3">
        <p className="mb-2 text-sm text-slate-600">Pilih yang memang dibutuhkan sekolah, lalu isi volume dan perkiraan harganya. Urut dari capaian terendah.</p>
        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
          {daftar.map((u) => (
            <li key={u.nama}><label className="flex items-start gap-3 py-2 text-sm">
              <input type="checkbox" checked={pilih.includes(u.nama)} onChange={(e) => setPilih((p) => (e.target.checked ? [...p, u.nama] : p.filter((x) => x !== u.nama)))} className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-700" />
              <span><span className="text-slate-900">{u.nama}</span><span className="block text-xs text-slate-600">{u.ind.map((r) => `${r.indikator} (${CAPAIAN[r.capaian]})`).join(", ")}{!u.kegiatan_kode && ". Kode kegiatan ARKAS dipilih sendiri"}</span></span>
            </label></li>
          ))}
        </ul>
        <button type="button" disabled={!terpilih.length} onClick={kirim} className="btn-outline btn-sm mt-3"><Plus size={14} /> Tambahkan {terpilih.length || ""} ke kebutuhan</button>
      </div>
    </details>
  );
}

function IsiTelaah({ data, rapor, masuk, pagu, ...ref }) {
  const { rows, ganti, tambah, hapus } = useRows(data?.rows || []);
  const total = totalBiaya(rows);
  const ada = new Set(rows.map((r) => r.alasan));
  const usulan = (rapor?.usulan?.length ? [] : rapor?.rows || []).filter((r) => r.benahi && perluBenahi(r))
    .map((r) => ({ ...KEBUTUHAN_BARU, id: idBaru(), kebutuhan: r.benahi.slice(0, 500), alasan: `${r.indikator}: ${CAPAIAN[r.capaian]}${r.akar ? `. ${r.akar}` : ""}`.slice(0, 1000), dasar: "rapor", prioritas: r.capaian === "kurang" ? "tinggi" : "sedang" }))
    .filter((r) => !ada.has(r.alasan));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Isian label="Tanggal telaah"><input type="date" name="tanggal" defaultValue={data?.tanggal || ""} className="input" /></Isian>
      </div>
      <Rows rows={rows} />
      {usulan.length > 0 && <button type="button" className="btn-outline btn-sm" onClick={() => tambah(...usulan)}><Wand2 size={14} /> Ambil {usulan.length} rencana benahi dari Rapor Pendidikan</button>}
      {rapor?.usulan?.length > 0 && <UsulanRapor rapor={rapor} rows={rows} tambah={tambah} />}
      {rows.length === 0 && <p className="text-sm text-slate-600">Catat apa yang benar-benar dibutuhkan sekolah tahun ini. Kebutuhan ini nanti bisa langsung dimasukkan ke rincian RKAS.</p>}
      <div className="space-y-2">
        {rows.map((r) => <Kebutuhan key={r._k} r={r} ganti={ganti} hapus={hapus} diRkas={masuk[r.id]} {...ref} />)}
      </div>
      <button type="button" onClick={() => tambah({ ...KEBUTUHAN_BARU, id: idBaru() })} className="btn-outline btn-sm"><Plus size={14} /> Tambah kebutuhan</button>
      <p className="text-sm font-semibold tabular-nums text-slate-900">Total kebutuhan Rp {fmt(total)} dari pagu Rp {fmt(pagu)}
        {pagu > 0 && total > pagu && <span className="block font-medium text-amber-800">Melebihi pagu Rp {fmt(total - pagu)}. Tetapkan prioritas supaya yang terpenting didahulukan.</span>}</p>
      <Isian label="Catatan telaah"><textarea name="catatan" rows={3} defaultValue={data?.catatan || ""} className="input" /></Isian>
    </>
  );
}

/* ---------- 4. Rapat ---------- */
function IsiRapat({ py, hadirinAwal }) {
  const { rows, ganti, tambah, hapus } = useRows(py.hadirin?.length ? py.hadirin : hadirinAwal);
  const [nama, setNama] = useState("");
  const [unsur, setUnsur] = useState("warga");
  const [jabatan, setJabatan] = useState("Guru");
  const banyak = nama.split("\n").map((x) => x.trim()).filter(Boolean);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Isian label="Tanggal rapat"><input type="date" name="tanggal_rapat" defaultValue={py.tanggal_rapat || ""} className="input" /></Isian>
        <Isian label="Waktu"><input name="waktu_rapat" defaultValue={py.waktu_rapat || ""} placeholder="mis. 09.00" className="input" /></Isian>
        <Isian label="Tempat"><input name="tempat_rapat" defaultValue={py.tempat_rapat || ""} className="input" /></Isian>
        <Isian label="Nomor undangan"><input name="nomor_undangan" defaultValue={py.nomor_undangan || ""} className="input" /></Isian>
      </div>
      <Rows rows={rows} />
      <fieldset className="space-y-2">
        <legend className="label">Peserta rapat ({rows.filter((r) => r.nama.trim()).length} orang)</legend>
        {rows.map((r) => (
          <div key={r._k} className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-[2fr_1.3fr_1.3fr_auto] sm:border-0 sm:p-0">
            <input aria-label="Nama peserta" placeholder="Nama" value={r.nama} onChange={(e) => ganti(r._k, { nama: e.target.value })} className="input col-span-3 sm:col-span-1" />
            <Pilihan aria-label="Unsur" opsi={UNSUR} value={r.unsur} onChange={(v) => ganti(r._k, { unsur: v })} />
            <input aria-label="Jabatan" placeholder="Jabatan" value={r.jabatan} onChange={(e) => ganti(r._k, { jabatan: e.target.value })} className="input" />
            <Hapus apa={`peserta ${r.nama}`} onClick={() => hapus(r._k)} />
          </div>
        ))}
      </fieldset>
      <button type="button" onClick={() => tambah({ nama: "", unsur: "warga", jabatan: "" })} className="btn-outline btn-sm"><Plus size={14} /> Tambah peserta</button>
      <details className="rounded-lg border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">Tambah banyak nama sekaligus</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Isian label="Satu nama per baris" className="sm:col-span-2"><textarea rows={5} value={nama} onChange={(e) => setNama(e.target.value)} className="input" /></Isian>
          <Isian label="Unsur"><Pilihan opsi={UNSUR} value={unsur} onChange={setUnsur} /></Isian>
          <Isian label="Jabatan"><input value={jabatan} onChange={(e) => setJabatan(e.target.value)} className="input" /></Isian>
          <div><button type="button" disabled={!banyak.length} onClick={() => { tambah(...banyak.map((n) => ({ nama: n, unsur, jabatan }))); setNama(""); }} className="btn-outline btn-sm">Tambahkan {banyak.length || ""} nama</button></div>
        </div>
      </details>
    </>
  );
}

/* ---------- 6. Notulen ---------- */
function IsiNotulen({ py, draf }) {
  const tandai = useContext(Ubah);
  const [isi, setIsi] = useState(py.pembahasan || "");
  return (
    <>
      <Isian label="Notulis" className="sm:max-w-sm"><input name="notulis" defaultValue={py.notulis || ""} className="input" /></Isian>
      <div>
        <Isian label="Pokok pembahasan"><textarea name="pembahasan" rows={10} value={isi} onChange={(e) => setIsi(e.target.value)} className="input" /></Isian>
        {draf && !isi.trim() && <button type="button" onClick={() => { setIsi(draf); tandai(true); }} className="btn-outline btn-sm mt-2"><Wand2 size={14} /> Susun dari data tahap 1–3</button>}
      </div>
      <Isian label="Hasil kesepakatan rapat"><textarea name="hasil" rows={6} defaultValue={py.hasil || ""} placeholder="Tulis keputusan yang benar-benar disepakati, mis. kebutuhan yang didahulukan dan yang ditunda" className="input" /></Isian>
    </>
  );
}

const ISI = { rapor: IsiRapor, evaluasi: IsiEvaluasi, telaah: IsiTelaah, rapat: IsiRapat, notulen: IsiNotulen };

export default function TahapanForm({ langkah, tahunId, ...data }) {
  const Isi = ISI[langkah];
  return <Form langkah={langkah} tahunId={tahunId}><Isi {...data} /></Form>;
}
