import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash } from "crypto";

const COOKIE = "rkas_session";

function secret() {
  const s = process.env.AUTH_SECRET || createHash("sha256").update("rkasmu:" + (process.env.DATABASE_URL || "dev")).digest("hex");
  return new TextEncoder().encode(s);
}

export async function createSession(user) {
  const token = await new SignJWT({ id: user.id, username: user.username, nama: user.nama, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
  const c = await cookies();
  c.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12 });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, secret());
    return payload;
  } catch {
    return null;
  }
}

export async function requireUser(roles) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (roles && !roles.includes(s.role)) redirect("/?err=akses");
  return s;
}

// Hak akses: kepsek mengesahkan & memverifikasi; bendahara/operator mencatat; admin semua.
export const canEdit = (s) => ["admin", "bendahara", "operator"].includes(s?.role);
export const canApprove = (s) => ["admin", "kepsek"].includes(s?.role);
