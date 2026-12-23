import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { q, one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSekolah } from "@/lib/tahun";
import { migrate, seedReferensi } from "@/lib/setup";
import { ROLES } from "@/lib/constants";
import { logoUrl } from "@/lib/logo";
import { PageHeader, Card, Field, Badge, Alert } from "@/components/ui";

export const maxDuration = 60;

const FIELDS = [
  ["nama", "Nama Sekolah"], ["npsn", "NPSN"], ["nss", "NSS"], ["npwp", "NPWP Sekolah"], ["yayasan", "Yayasan Penyelenggara"],
  ["alamat", "Alamat"], ["desa", "Desa/Kelurahan"], ["kecamatan", "Kecamatan"], ["kabupaten", "Kabupaten/Kota"], ["provinsi", "Provinsi"],
  ["kode_pos", "Kode Pos"], ["telepon", "Telepon"], ["email", "Email"], ["kota_ttd", "Kota Tanda Tangan"],
  ["kepsek_nama", "Nama Kepala Sekolah"], ["kepsek_nip", "NIP/NIY Kepala Sekolah"],
  ["bendahara_nama", "Nama Bendahara"], ["bendahara_nip", "NIP/NIY Bendahara"],
  ["komite_nama", "Ketua Komite Sekolah"], ["pengurus_barang_nama", "Pengurus Barang"], ["pengurus_barang_nip", "NIP/NIY Pengurus Barang"],
  ["bank_nama", "Nama Bank"], ["bank_rekening", "Nomor Rekening BOS"], ["bank_atas_nama", "Rekening Atas Nama (lembaga)"],
];

async function simpanSekolah(fd) {
  "use server";
  await requireUser(["admin", "kepsek", "bendahara"]);
  const cols = FIELDS.map((f) => f[0]);
  const vals = cols.map((c) => (fd.get(c) || "").toString().trim() || null);
  const sets = cols.map((c, i) => `${c}=$${i + 1}`).join(", ");
  await q(`UPDATE sekolah SET ${sets}, status=$${cols.length + 1}, batas_kas_tunai=$${cols.length + 2}, ppn_persen=$${cols.length + 3}, batas_perbaikan=$${cols.length + 4}, updated_at=now() WHERE id=1`, [
    ...vals, fd.get("status") || "swasta", Number(fd.get("batas_kas_tunai") || 5000000), Number(fd.get("ppn_persen") || 11), Number(fd.get("batas_perbaikan") || 17400000),
  ]);
  revalidatePath("/", "layout");
  redirect("/pengaturan?ok=sekolah");
}

async function simpanLogo(fd) {
  "use server";
  await requireUser(["admin", "kepsek", "bendahara"]);
  if (fd.get("hapus") === "1") {
    await q("UPDATE sekolah SET logo_url=NULL, updated_at=now() WHERE id=1");
  } else {
    const f = fd.get("logo");
    if (!f || typeof f === "string" || !f.size) redirect("/pengaturan?err=logo");
    if (!/^image\/(png|jpe?g|webp|svg\+xml|gif)$/.test(f.type) || f.size > 2 * 1024 * 1024) redirect("/pengaturan?err=logo");
    const data = `data:${f.type};base64,${Buffer.from(await f.arrayBuffer()).toString("base64")}`;
    await q("UPDATE sekolah SET logo_url=$1, updated_at=now() WHERE id=1", [data]);
  }
  revalidatePath("/", "layout");
  redirect("/pengaturan?ok=logo");
}

async function simpanGuru(fd) {
  "use server";
  await requireUser(["admin", "kepsek", "bendahara", "operator"]);
  const nama = [...new Set(String(fd.get("guru") || "").split("\n").map((x) => x.replace(/\s+/g, " ").trim().slice(0, 150)).filter(Boolean))].slice(0, 200);
  await q("UPDATE sekolah SET daftar_guru=$1, updated_at=now() WHERE id=1", [nama.sort((a, b) => a.localeCompare(b, "id")).join("\n") || null]);
  revalidatePath("/", "layout");
  redirect("/pengaturan?ok=guru");
}

async function tambahTahun(fd) {
  "use server";
  await requireUser(["admin", "kepsek", "bendahara"]);
  const t = Number(fd.get("tahun"));
  if (t > 2000) await q("INSERT INTO tahun_anggaran (tahun) VALUES ($1) ON CONFLICT DO NOTHING", [t]);
  revalidatePath("/pengaturan");
}

async function aktifkanTahun(fd) {
  "use server";
  await requireUser(["admin", "kepsek", "bendahara"]);
  await q("UPDATE tahun_anggaran SET aktif = (id = $1)", [Number(fd.get("id"))]);
  revalidatePath("/", "layout");
}

async function salinRkas(fd) {
  "use server";
  await requireUser(["admin", "bendahara"]);
  const dari = Number(fd.get("dari")), ke = Number(fd.get("ke"));
  if (!dari || !ke || dari === ke) return;
  await q(`INSERT INTO sumber_dana (tahun_id, kode, nama, pagu, pagu_tahap1, pagu_tahap2, keterangan)
           SELECT $2, kode, nama, pagu, pagu_tahap1, pagu_tahap2, keterangan FROM sumber_dana s WHERE tahun_id=$1
           AND NOT EXISTS (SELECT 1 FROM sumber_dana x WHERE x.tahun_id=$2 AND x.kode=s.kode)`, [dari, ke]);
  await q(`INSERT INTO rkas_item (tahun_id, sumber_dana_id, kegiatan_kode, kegiatan_uraian, komponen, rekening_kode, barang_id, uraian, spesifikasi, satuan, volume, harga_satuan, harga_maks, tahap, bulan, is_buku, keterangan)
           SELECT $2, (SELECT x.id FROM sumber_dana x JOIN sumber_dana o ON o.kode=x.kode WHERE o.id=r.sumber_dana_id AND x.tahun_id=$2 LIMIT 1),
           kegiatan_kode, kegiatan_uraian, komponen, rekening_kode, barang_id, uraian, spesifikasi, satuan, volume, harga_satuan, harga_maks, tahap, bulan, is_buku, keterangan
           FROM rkas_item r WHERE tahun_id=$1`, [dari, ke]);
  redirect("/pengaturan?ok=salin");
}

async function tambahUser(fd) {
  "use server";
  await requireUser(["admin"]);
  const username = String(fd.get("username") || "").trim().toLowerCase();
  const pw = String(fd.get("password") || "");
  if (!username || pw.length < 6) redirect("/pengaturan?err=user");
  await q("INSERT INTO users (username, nama, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (username) DO UPDATE SET nama=EXCLUDED.nama, password_hash=EXCLUDED.password_hash, role=EXCLUDED.role", [
    username, fd.get("nama") || username, await bcrypt.hash(pw, 10), fd.get("role") || "bendahara",
  ]);
  redirect("/pengaturan?ok=user");
}

async function hapusUser(fd) {
  "use server";
  const s = await requireUser(["admin"]);
  const id = Number(fd.get("id"));
  if (id !== s.id) await q("DELETE FROM users WHERE id=$1", [id]);
  revalidatePath("/pengaturan");
}

async function gantiPassword(fd) {
  "use server";
  const s = await requireUser();
  const u = await one("SELECT * FROM users WHERE id=$1", [s.id]);
  const lama = String(fd.get("lama") || ""), baru = String(fd.get("baru") || "");
  if (!u || !(await bcrypt.compare(lama, u.password_hash)) || baru.length < 6) redirect("/pengaturan?err=pw");
  await q("UPDATE users SET password_hash=$1 WHERE id=$2", [await bcrypt.hash(baru, 10), s.id]);
  redirect("/pengaturan?ok=pw");
}

async function muatUlangReferensi() {
  "use server";
  await requireUser(["admin"]);
  await migrate();
  await seedReferensi({ force: true });
  redirect("/pengaturan?ok=ref");
}

const MSG = { guru: "Daftar guru disimpan.", sekolah: "Identitas sekolah disimpan.", user: "Pengguna disimpan.", pw: "Kata sandi diganti.", ref: "Referensi ARKAS dimuat ulang.", salin: "RKAS berhasil disalin.", logo: "Logo sekolah diperbarui." };
const ERR = { user: "Username wajib & kata sandi minimal 6 karakter.", pw: "Kata sandi lama salah atau kata sandi baru kurang dari 6 karakter.", logo: "Pilih file gambar PNG/JPG/WEBP/SVG maksimal 2 MB." };

export default async function Pengaturan({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const s = await getSekolah();
  const tahun = await q("SELECT t.*, (SELECT count(*) FROM rkas_item r WHERE r.tahun_id=t.id)::int AS n FROM tahun_anggaran t ORDER BY tahun DESC");
  const users = me.role === "admin" ? await q("SELECT id, username, nama, role FROM users ORDER BY id") : [];
  const ref = await one("SELECT (SELECT count(*) FROM ref_barang)::int b, (SELECT count(*) FROM ref_kegiatan)::int k, (SELECT count(*) FROM ref_rekening)::int r");

  return (
    <>
      <PageHeader title="Pengaturan" subtitle="Identitas sekolah, tim BOS, tahun anggaran, dan pengguna" />
      <div className="space-y-4">
        {sp?.ok && <Alert tone="green">{MSG[sp.ok]}</Alert>}
        {sp?.err && <Alert tone="red">{ERR[sp.err]}</Alert>}

        <Card title="Logo Sekolah">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50">
              <img src={logoUrl(s)} alt="Logo sekolah" className="h-20 w-20 object-contain" />
            </div>
            <form action={simpanLogo} className="flex flex-1 flex-wrap items-end gap-2">
              <Field label="Unggah logo (PNG/JPG/SVG, maks. 2 MB, latar transparan lebih baik)" className="min-w-64 flex-1">
                <input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-700" />
              </Field>
              <button className="btn-primary">Simpan Logo</button>
            </form>
            {s.logo_url && <form action={simpanLogo}><input type="hidden" name="hapus" value="1" /><button className="btn-ghost text-red-600">Hapus</button></form>}
          </div>
          <p className="mt-3 text-xs text-slate-500">{s.logo_url ? "Memakai logo unggahan. Hapus untuk kembali ke logo bawaan." : "Memakai logo bawaan SMK Mamba'ul Ulum Mojokerto."} Logo tampil di menu samping, halaman login, ikon tab browser, kop semua laporan, kwitansi, BAST, dan template nota.</p>
        </Card>

        <Card title="Identitas Sekolah & Tim BOS (Pasal 65 Permendikdasmen 8/2026)">
          <form action={simpanSekolah} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FIELDS.map(([k, l]) => (
              <Field key={k} label={l}><input name={k} defaultValue={s[k] || ""} className="input" /></Field>
            ))}
            <Field label="Status Sekolah" hint="Batas honor: negeri 20%, swasta 40% dari BOS Reguler">
              <select name="status" defaultValue={s.status || "swasta"} className="input">
                <option value="swasta">Swasta (diselenggarakan masyarakat)</option>
                <option value="negeri">Negeri</option>
              </select>
            </Field>
            <Field label="Batas Saldo Kas Tunai (Rp)"><input name="batas_kas_tunai" type="number" defaultValue={Number(s.batas_kas_tunai || 5000000)} className="input" /></Field>
            <Field label="Tarif PPN efektif (%)" hint="11% (12% × DPP 11/12)"><input name="ppn_persen" type="number" step="0.01" defaultValue={Number(s.ppn_persen || 11)} className="input" /></Field>
            <Field label="Batas nilai perbaikan bangunan ringan (Rp)" hint="Batas kapitalisasi Pergub Jatim 52/2024: 17.400.000"><input name="batas_perbaikan" type="number" defaultValue={Number(s.batas_perbaikan || 17400000)} className="input" /></Field>
            <div className="sm:col-span-2 lg:col-span-3"><button className="btn-primary">Simpan Identitas</button></div>
          </form>
        </Card>

        <Card title="Daftar Guru">
          <form action={simpanGuru} className="space-y-3">
            <Field label="Nama guru, satu per baris. Menjadi pilihan penanggung jawab di RKJM dan RKT."><textarea name="guru" rows={8} defaultValue={s.daftar_guru || ""} key={s.daftar_guru} className="input" /></Field>
            <button className="btn-primary">Simpan Daftar Guru</button>
          </form>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Tahun Anggaran">
            <table className="tbl mb-4">
              <thead><tr><th>Tahun</th><th>Status RKAS</th><th>Item</th><th></th></tr></thead>
              <tbody>
                {tahun.map((t) => (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.tahun} {t.aktif && <Badge tone="green">aktif</Badge>}</td>
                    <td className="capitalize">{t.status_rkas}</td>
                    <td>{t.n}</td>
                    <td className="text-right">
                      {!t.aktif && <form action={aktifkanTahun}><input type="hidden" name="id" value={t.id} /><button className="btn-outline btn-sm">Aktifkan</button></form>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <form action={tambahTahun} className="flex gap-2">
              <input name="tahun" type="number" placeholder="Tahun baru, mis. 2028" className="input" />
              <button className="btn-outline">Tambah</button>
            </form>
            {tahun.length > 1 && (
              <form action={salinRkas} className="mt-3 flex flex-wrap items-end gap-2">
                <Field label="Salin RKAS dari"><select name="dari" className="input">{tahun.map((t) => <option key={t.id} value={t.id}>{t.tahun}</option>)}</select></Field>
                <Field label="ke"><select name="ke" className="input">{tahun.map((t) => <option key={t.id} value={t.id}>{t.tahun}</option>)}</select></Field>
                <button className="btn-outline">Salin</button>
              </form>
            )}
          </Card>

          <Card title="Ganti Kata Sandi Saya">
            <form action={gantiPassword} className="grid gap-3">
              <Field label="Kata sandi lama"><input name="lama" type="password" className="input" /></Field>
              <Field label="Kata sandi baru"><input name="baru" type="password" className="input" minLength={6} /></Field>
              <div><button className="btn-primary">Ganti</button></div>
            </form>
          </Card>
        </div>

        {me.role === "admin" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Pengguna">
              <table className="tbl mb-4">
                <thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th></th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.nama}</td><td>{u.username}</td><td>{ROLES[u.role]}</td>
                      <td className="text-right">{u.id !== me.id && <form action={hapusUser}><input type="hidden" name="id" value={u.id} /><button className="btn-ghost btn-sm text-red-600">Hapus</button></form>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <form action={tambahUser} className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama"><input name="nama" className="input" /></Field>
                <Field label="Username"><input name="username" className="input" /></Field>
                <Field label="Kata sandi"><input name="password" type="password" className="input" /></Field>
                <Field label="Peran"><select name="role" className="input">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <div className="sm:col-span-2"><button className="btn-primary">Tambah / Perbarui Pengguna</button></div>
              </form>
            </Card>
            <Card title="Referensi ARKAS 2027">
              <p className="text-sm">Kode kegiatan: <b>{ref.k}</b> · Rekening belanja: <b>{ref.r}</b> · Barang/jasa (HPS): <b>{ref.b.toLocaleString("id-ID")}</b></p>
              <p className="mt-2 text-xs text-slate-500">Sumber: Referensi Kode Reguler, Rekening Belanja Operasi (5.1) & Modal (5.2), Barang Jasa, dan Barang Modal — Manajemen Aplikasi RKAS 2027. Ditambah kegiatan khusus SMK (komponen j & k).</p>
              <form action={muatUlangReferensi} className="mt-4"><button className="btn-outline">Muat Ulang Referensi & Perbarui Struktur DB</button></form>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
