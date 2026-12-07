import { q } from "@/lib/db";
import { getSekolah } from "@/lib/tahun";
import PrintBar from "@/components/PrintBar";
import { logoUrl } from "@/lib/logo";

export default async function Page() {
  const s = await getSekolah();
  const list = await q("SELECT *, tanggal_perolehan::text AS tgl FROM aset ORDER BY id");
  return (
    <>
      <PrintBar title="Label Aset" />
      <div className="sheet">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {list.map((a) => (
            <div key={a.id} style={{ border: "2px solid #000", padding: 6, fontSize: 10, pageBreakInside: "avoid" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "center", fontWeight: "bold", borderBottom: "1px solid #000", paddingBottom: 2 }}><img src={logoUrl(s)} alt="" style={{ width: 20, height: 20 }} />MILIK {(s.nama || "SMK MAMBAUL ULUM").toUpperCase()}</div>
              <div style={{ textAlign: "center", fontFamily: "monospace", fontSize: 12, fontWeight: "bold", margin: "4px 0" }}>{a.label_kode || "BELUM BERKODE"}</div>
              <div>{a.nama}</div>
              <div>Tahun: {(a.tgl || "").slice(0, 4)} · Sumber: BOSP</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
