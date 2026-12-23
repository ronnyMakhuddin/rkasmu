import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser, canEdit } from "@/lib/auth";
import { getTahunAktif, getSekolah, getSumberDana } from "@/lib/tahun";
import { getTahapan, realisasiBosp, periksaKebutuhan } from "@/lib/penyusunan";
import { CAPAIAN, PRIORITAS, tanggalJanggal, urutPrioritas, biaya } from "@/lib/tahapan";
import { getGuru, getRencana } from "@/lib/rencana-data";
import { ID_BARANG_SARAN } from "@/lib/saran-kebutuhan";
import { ID_BARANG_RUTIN, maksHonor } from "@/lib/saran-rutin";
import { rp } from "@/lib/format";
import { PageHeader, Card, Alert, Empty } from "@/components/ui";
import TahapanForm from "@/components/TahapanForm";
import BerkasTahapan from "@/components/BerkasTahapan";
import KebutuhanKeRkas from "@/components/KebutuhanKeRkas";
import { CheckCircle2, Circle, Printer, ArrowRight, ClipboardList } from "lucide-react";

const JUDUL = { rapor: "Tinjauan Rapor Pendidikan", evaluasi: "Evaluasi BOSP tahun berjalan", telaah: "Telaah kebutuhan", rapat: "Rapat pembahasan", foto: "Foto rapat", notulen: "Notulen & daftar hadir", rkas: "Masukkan ke RKAS" };
const CETAK = {
  rapor: [["rapor", "Hasil tinjauan"]], evaluasi: [["evaluasi", "Hasil evaluasi"]], telaah: [["telaah", "Daftar kebutuhan"]],
  rapat: [["undangan", "Undangan"], ["hadir", "Daftar hadir"]], foto: [["foto", "Lampiran foto"]], notulen: [["notulen", "Notulen"], ["hadir", "Daftar hadir"]], rkas: [],
};

/** Bahan pokok pembahasan notulen, disusun dari isi tahap 1–3 tanpa menambah keputusan rapat. */
function drafPembahasan(py) {
  const b = [];
  const ind = (py.rapor_data?.rows || []).filter((r) => r.capaian);
  if (ind.length) b.push("Tinjauan Rapor Pendidikan:", ...ind.map((r) => `- ${r.indikator}: ${CAPAIAN[r.capaian]}${r.benahi ? `. Rencana benahi: ${r.benahi}` : ""}`), "");
  const ev = py.evaluasi_data;
  const ang = (ev?.rows || []).reduce((a, r) => a + r.anggaran, 0), real = (ev?.rows || []).reduce((a, r) => a + r.realisasi, 0);
  if (ang || real) b.push(`Evaluasi BOSP Tahun ${ev.tahun || "berjalan"}:`, `- Anggaran ${rp(ang)}, realisasi ${rp(real)}${ang ? ` (${Math.round((real / ang) * 100)}%)` : ""}`, ...(ev.kesimpulan ? [`- ${ev.kesimpulan}`] : []), "");
  const keb = urutPrioritas(py.telaah_data?.rows || []);
  if (keb.length) b.push("Telaah kebutuhan sekolah:", ...keb.map((r) => `- ${r.kebutuhan} (prioritas ${PRIORITAS[r.prioritas].toLowerCase()}): ${rp(biaya(r))}`));
  return b.join("\n").trim();
}

const kelompok = (rows, f) => Object.entries(Object.groupBy(rows, (r) => r[f] || "Lainnya"));

export default async function Tahapan({ searchParams }) {
  const me = await requireUser();
  const sp = await searchParams;
  const t = await getTahunAktif();
  const { py, berkas, tahap, selesai, kebutuhan, masuk } = await getTahapan(t);
  const langkah = Object.hasOwn(JUDUL, sp?.langkah || "") ? sp.langkah : tahap.find((x) => !x.ok)?.key || "rkas";
  const i = tahap.findIndex((x) => x.key === langkah);
  const kini = tahap[i];
  const lanjut = kini ? tahap[i + 1]?.key || "rkas" : null;
  const janggal = tanggalJanggal(py);

  let isi;
  if (langkah === "rapor") {
    isi = { data: py.rapor_data };
  } else if (langkah === "evaluasi") {
    isi = { data: py.evaluasi_data, tahunBerjalan: t.tahun - 1, dariBku: await realisasiBosp(t.tahun - 1) };
  } else if (langkah === "telaah") {
    const [kegiatan, rekening, sumber, { kelompok: program }, barang, guru, sekolah, [rkasLain]] = await Promise.all([
      q("SELECT kode, sub_program, uraian FROM ref_kegiatan ORDER BY sub_program, kode"), q("SELECT kode, nama, blok FROM ref_rekening ORDER BY blok, kode"), getSumberDana(t.id), getRencana(t),
      q("SELECT id, nama, satuan, kode_rekening, harga_maks::float8 AS harga_maks FROM ref_barang WHERE id = ANY($1::text[])", [[...ID_BARANG_SARAN, ...ID_BARANG_RUTIN]]), getGuru(), getSekolah(),
      q(`SELECT COALESCE(sum(r.jumlah), 0)::float8 AS total, COALESCE(sum(r.jumlah) FILTER (WHERE r.komponen='l'), 0)::float8 AS honor, COALESCE(sum(r.jumlah) FILTER (WHERE r.is_buku), 0)::float8 AS buku
         FROM rkas_item r JOIN sumber_dana s ON s.id=r.sumber_dana_id WHERE r.tahun_id=$1 AND s.kode='BOSP_REG' AND r.kebutuhan_id IS NULL`, [t.id])]);
    const reguler = sumber.filter((s) => s.kode === "BOSP_REG");
    isi = {
      rkt: program.flatMap((p) => p.kegiatan.map((k) => ({ id: k.id, kegiatan: k.kegiatan, kegiatan_kode: k.kegiatan_kode, biaya: k.biaya, mulai: k.mulai, capaian: p.capaian, alasan: `${p.kode} ${p.indikator}${p.capaian ? `: ${CAPAIAN[p.capaian]}` : ""}${k.akar ? `. Akar masalah: ${k.akar}` : ""}`.trim() }))),
      barang: Object.fromEntries(barang.map((b) => [b.id, b])), jumlahGuru: guru.length,
      rutin: reguler.length === 1 && Number(reguler[0].pagu) > 0 ? { pagu: Number(reguler[0].pagu), sumberId: reguler[0].id, lain: rkasLain, status: sekolah.status, maks: maksHonor(sekolah.status) } : null,
      data: py.telaah_data, rapor: py.rapor_data, masuk, pagu: sumber.reduce((a, s) => a + Number(s.pagu), 0), sumber: sumber.map((s) => ({ id: s.id, nama: s.nama })),
      kegiatan: kelompok(kegiatan, "sub_program"), rekening: kelompok(rekening, "blok"),
    };
  } else if (langkah === "rapat") {
    const s = await getSekolah();
    isi = { py, hadirinAwal: [["kepsek", "Kepala Sekolah", s.kepsek_nama], ["bosp", "Bendahara BOSP", s.bendahara_nama], ["komite", "Ketua Komite Sekolah", s.komite_nama]].map(([unsur, jabatan, nama]) => ({ unsur, jabatan, nama: nama || "" })) };
  } else if (langkah === "notulen") {
    isi = { py, draf: drafPembahasan(py) };
  }

  let rkas = null;
  if (langkah === "rkas") {
    const [hasil, sisa] = await Promise.all([
      periksaKebutuhan(kebutuhan.filter((k) => !masuk[k.id]), t.id),
      q(`SELECT s.id, s.nama, (s.pagu - COALESCE((SELECT sum(jumlah) FROM rkas_item r WHERE r.sumber_dana_id=s.id), 0))::float8 AS sisa FROM sumber_dana s WHERE s.tahun_id=$1 ORDER BY s.id`, [t.id])]);
    rkas = { hasil, sisa };
  }
  const nMasuk = kebutuhan.filter((k) => masuk[k.id]).length;
  const cetak = CETAK[langkah];

  return (
    <>
      <PageHeader title="Tahapan Penyusunan RKAS" subtitle={`Tahun Anggaran ${t.tahun} · ${selesai} dari ${tahap.length} tahap terpenuhi`}>
        <Link href="/cetak/penyusunan?bagian=semua" target="_blank" className="btn-outline"><Printer size={16} /> Cetak semua berkas</Link>
        <Link href="/perencanaan/rkas" className="btn-outline"><ClipboardList size={16} /> Penyusunan RKAS</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-[17rem_1fr] lg:items-start">
        <nav aria-label="Tahapan" className="card p-2">
          <ol>
            {[...tahap, { key: "rkas" }].map((x, n) => {
              const ok = x.key === "rkas" ? kebutuhan.length > 0 && nMasuk === kebutuhan.length : x.ok;
              return (
                <li key={x.key}>
                  <Link href={`?langkah=${x.key}`} aria-current={x.key === langkah ? "step" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${x.key === langkah ? "bg-brand-50 font-semibold text-brand-900" : "text-slate-700 hover:bg-slate-50"}`}>
                    {ok ? <CheckCircle2 size={18} className="shrink-0 text-emerald-600" aria-label="Terpenuhi" /> : <Circle size={18} className="shrink-0 text-slate-400" aria-label="Belum terpenuhi" />}
                    <span>{x.key !== "rkas" && `${n + 1}. `}{JUDUL[x.key]}{x.key === "rkas" && kebutuhan.length > 0 && ` (${nMasuk}/${kebutuhan.length})`}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="min-w-0 space-y-4">
          {sp?.err === "tahun" && <Alert tone="red" title="Belum disimpan">Tahun anggaran aktif sudah berganti sejak halaman dibuka. Periksa tahun di atas lalu isi kembali.</Alert>}
          {sp?.ok && kini?.ok && <Alert tone="green">Tersimpan. Tahap ini sudah terpenuhi.</Alert>}
          {kini && !kini.ok && (
            <Alert tone={sp?.ok ? "yellow" : "blue"} title={sp?.ok ? "Tersimpan. Masih perlu dilengkapi:" : "Untuk memenuhi tahap ini:"}>
              <ul className="list-disc pl-5">{kini.kurang.map((k) => <li key={k}>{k}</li>)}</ul>
            </Alert>
          )}
          {["rapor", "evaluasi", "telaah", "rapat"].includes(langkah) && janggal.length > 0 && (
            <Alert tone="yellow" title="Periksa urutan tanggal">{janggal.join(", ")} tercatat setelah tanggal rapat, padahal hasilnya menjadi bahan rapat.</Alert>
          )}

          {langkah === "rapor" && <Alert tone="blue">{py.rapor_data?.rows?.length ? "Isi di bawah berasal dari rapor yang diunggah. Untuk menggantinya, buka" : "Supaya terisi otomatis, unggah Excel rapor di"} <Link href="/perencanaan/rapor" className="font-semibold underline">Unggah Rapor</Link>.</Alert>}
          <Card title={JUDUL[langkah]} action={cetak.length > 0 && (
            <span className="flex shrink-0 flex-wrap justify-end gap-2 pl-3">{cetak.map(([b, l]) => <Link key={b} href={`/cetak/penyusunan?bagian=${b}`} target="_blank" className="btn-outline btn-sm"><Printer size={14} /> {l}</Link>)}</span>
          )}>
            {isi && <TahapanForm key={`${t.id}-${langkah}-${langkah === "rapor" ? berkas.filter((b) => b.jenis === "rapor").at(-1)?.id : ""}`} langkah={langkah} tahunId={t.id} {...isi} />}
            {langkah === "foto" && <BerkasTahapan tahunId={t.id} jenis={["foto"]} berkas={berkas} />}
            {rkas && (rkas.hasil.length === 0
              ? <Empty>{kebutuhan.length ? "Semua kebutuhan hasil telaah sudah ada di RKAS." : <>Belum ada kebutuhan. Catat dulu di <Link href="?langkah=telaah" className="font-semibold text-brand-700 underline">Telaah kebutuhan</Link>.</>}</Empty>
              : <>
                <p className="mb-4 text-sm text-slate-600">Diurutkan dari prioritas tertinggi. Yang masih muat di sisa pagu sudah terpilih; sesuaikan dengan hasil kesepakatan rapat.</p>
                <KebutuhanKeRkas key={rkas.hasil.map((h) => h.id + h.status).join()} hasil={rkas.hasil} sisa={rkas.sisa} tahunId={t.id}
                  terkunci={!canEdit(me) ? "Hanya bendahara, operator, atau admin yang dapat mengisi RKAS." : t.status_rkas !== "draft" ? "RKAS sedang diajukan atau sudah disahkan. Buat revisi RKAS untuk menambah rincian." : ""} />
              </>)}
          </Card>

          {langkah === "rapor" && <Card title="Berkas Rapor Pendidikan"><BerkasTahapan tahunId={t.id} jenis={["rapor"]} berkas={berkas} /></Card>}
          {langkah === "notulen" && (
            <Card title="Berkas bertanda tangan">
              <p className="mb-4 text-sm text-slate-600">Simpan notulen di atas, cetak bersama daftar hadir, minta tanda tangan, lalu unggah hasil pindai atau fotonya.</p>
              <BerkasTahapan tahunId={t.id} jenis={["notulen", "daftar_hadir", "gabungan"]} berkas={berkas} />
            </Card>
          )}
          {lanjut && <Link href={`?langkah=${lanjut}`} className="btn-outline">Lanjut: {JUDUL[lanjut]} <ArrowRight size={16} /></Link>}
          {langkah === "rkas" && <Link href="/perencanaan/rkas" className="btn-outline">Buka rincian RKAS <ArrowRight size={16} /></Link>}
        </div>
      </div>
    </>
  );
}
