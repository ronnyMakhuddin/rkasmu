import { getSession } from "@/lib/auth";
import { getTahunAktif } from "@/lib/tahun";
import { buatTemplateRkas } from "@/lib/template-rkas";

export const maxDuration = 60;

export async function GET(req) {
  if (!(await getSession())) return Response.redirect(new URL("/login", req.url));
  const t = await getTahunAktif();
  return new Response(await buatTemplateRkas(t), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Template-RKAS-${t.tahun}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
