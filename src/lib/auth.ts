import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, type Organization } from "./db";

const SESSION_COOKIE = "session";
const SESSION_DURATION_SEC = 60 * 60 * 24; // 24時間

function getSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET || "dev-only-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  orgId: number;
  loginId: string;
  name: string;
  role: "user" | "admin";
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SEC}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DURATION_SEC,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Cookie からセッションを検証して返す。無効なら null。 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      orgId: payload.orgId as number,
      loginId: payload.loginId as string,
      name: payload.name as string,
      role: payload.role as "user" | "admin",
    };
  } catch {
    return null;
  }
}

/** セッションに対応する団体を DB から取得する（削除済み等は null）。 */
export async function getSessionOrg(): Promise<Organization | null> {
  const session = await getSession();
  if (!session) return null;
  const org = getDb()
    .prepare("SELECT * FROM organizations WHERE id = ?")
    .get(session.orgId) as Organization | undefined;
  return org ?? null;
}

/** 未ログインなら /login へリダイレクトする。 */
export async function requireOrg(): Promise<Organization> {
  const org = await getSessionOrg();
  if (!org) redirect("/login");
  return org;
}

/** 管理者でなければリダイレクトする。 */
export async function requireAdmin(): Promise<Organization> {
  const org = await requireOrg();
  if (org.role !== "admin") redirect("/");
  return org;
}
