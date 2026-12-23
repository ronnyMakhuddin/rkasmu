import { getSekolah, getTahunAktif } from "@/lib/tahun";
import LembarRkas from "@/components/LembarRkas";
import PrintBar from "@/components/PrintBar";

export default async function Page() {
  const [s, t] = await Promise.all([getSekolah(), getTahunAktif()]);
  return (
    <>
      <PrintBar title={`RKAS ${t.tahun}`} />
      <LembarRkas s={s} t={t} />
    </>
  );
}
