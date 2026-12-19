import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { cookies } from "next/headers";
import { sql } from "./db";

const COOKIE = "bv_admin_session";
const MAX_AGE_SEC = 60 * 60 * 12;

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

async function kvGet(name: string): Promise<string | null> {
  const rows = await sql<{ value: string }>("select value from app_kv where name = $1", [name]);
  return rows[0]?.value ?? null;
}

async function kvSet(name: string, value: string): Promise<void> {
  await sql(
    `insert into app_kv (name, value, updated_at) values ($1, $2, now())
     on conflict (name) do update set value = excluded.value, updated_at = now()`,
    [name, value],
  );
}

export async function getAdminPassword(): Promise<string | null> {
  const fromEnv = process.env.BV_TRAINING_ADMIN_PASSWORD?.trim() ?? "";
  if (fromEnv) return fromEnv;
  if (published()) return null;
  let local = await kvGet("local_admin_password");
  if (!local) {
    local = randomBytes(18).toString("base64url");
    await kvSet("local_admin_password", local);
  }
  await writeFile(".admin-password.local", `${local}\n`, { encoding: "utf8" }).catch(() => undefined);
  return local;
}

async function sessionSecret(): Promise<string> {
  let secret = await kvGet("admin_session_secret");
  if (!secret) {
    secret = randomBytes(32).toString("hex");
    await kvSet("admin_session_secret", secret);
  }
  return secret;
}

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function passwordMatches(candidate: string): Promise<boolean> {
  const expected = await getAdminPassword();
  if (!expected) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(Buffer.alloc(32), Buffer.alloc(32));
    return false;
  }
  return timingSafeEqual(a, b);
}

export async function createSessionCookie(): Promise<string> {
  const secret = await sessionSecret();
  const exp = String(Date.now() + MAX_AGE_SEC * 1000);
  const nonce = randomBytes(8).toString("hex");
  const payload = `${exp}.${nonce}`;
  return `${payload}.${sign(secret, payload)}`;
}

export async function sessionIsValid(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [exp, nonce, mac] = parts;
  if (!exp || !nonce || !mac) return false;
  if (Number(exp) < Date.now()) return false;
  const secret = await sessionSecret();
  return safeEqual(mac, sign(secret, `${exp}.${nonce}`));
}

export async function readAdminSession(): Promise<boolean> {
  const jar = await cookies();
  return sessionIsValid(jar.get(COOKIE)?.value);
}

export function sessionCookieHeader(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SEC}${secure}`;
}

export function clearSessionCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function requestIsAdminMutation(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = request.headers.get("origin");
  return Boolean(origin);
}

export async function requireAdmin(request: Request): Promise<Response | null> {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)bv_admin_session=([^;]+)/);
  const ok = await sessionIsValid(match?.[1]);
  if (!ok) {
    return Response.json({ error: "Admin authentication required." }, { status: 401 });
  }
  return null;
}

export { COOKIE as ADMIN_COOKIE };
